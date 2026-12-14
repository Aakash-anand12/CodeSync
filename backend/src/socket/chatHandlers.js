import { EVENTS } from './events.js';
import { AppError, ErrorCodes, toClientError } from '../utils/AppError.js';
import { TokenBucket } from '../utils/rateLimiter.js';
import { validateMemberId, validateMessageText } from '../utils/validation.js';

const noop = () => {};

/**
 * Room chat (everyone in the room) and private 1-to-1 messages.
 *
 * Security rules for private messages:
 * - The sender is always the member tied to this socket on the server; anything the
 *   client says about who it is (from, name, socket id) is ignored.
 * - The recipient is looked up by public member id among the online members of the
 *   sender's own room. Socket ids are never accepted from clients.
 * - A private message is emitted only to the recipient's socket, never to the room.
 */
export function registerChatHandlers(io, socket, roomManager) {
  const limiter = new TokenBucket(8, 5_000); // 8 messages per 5 seconds, room and private combined

  const handle = (fn) => (payload, ack) => {
    const reply = typeof ack === 'function' ? ack : typeof payload === 'function' ? payload : noop;
    try {
      if (!limiter.take()) {
        throw new AppError(ErrorCodes.RATE_LIMITED, 'You are sending messages too fast. Wait a moment.', 429);
      }
      const membership = roomManager.getMembership(socket.id);
      if (!membership) throw new AppError(ErrorCodes.NOT_IN_ROOM, 'Join a room before sending messages.', 403);
      reply({ ok: true, message: fn(membership, payload ?? {}) });
    } catch (err) {
      if (!err?.code) console.error('[socket] chat failed:', err);
      reply({ ok: false, error: toClientError(err) });
    }
  };

  socket.on(
    EVENTS.CHAT_SEND,
    handle(({ room, member }, payload) => {
      const text = validateMessageText(payload.text);
      const message = roomManager.addRoomMessage(room, member, text);
      socket.to(room.id).emit(EVENTS.CHAT_MESSAGE, message); // the sender gets it in the reply
      return message;
    }),
  );

  socket.on(
    EVENTS.PRIVATE_SEND,
    handle(({ room, member }, payload) => {
      const toId = validateMemberId(payload.toId);
      const text = validateMessageText(payload.text);
      if (toId === member.id) throw new AppError(ErrorCodes.INVALID_RECIPIENT, "You can't send a private message to yourself.");

      const recipient = roomManager.findOnlineMember(room, toId);
      if (!recipient) {
        if (roomManager.isKnownMemberId(room, toId)) {
          throw new AppError(ErrorCodes.RECIPIENT_OFFLINE, 'This person is offline. They will not get messages until they come back.', 409);
        }
        throw new AppError(ErrorCodes.RECIPIENT_NOT_FOUND, 'That person is not in this room.', 404);
      }

      const message = room.privateMessages.add({ from: member, to: recipient, text });
      io.to(recipient.socketId).emit(EVENTS.PRIVATE_MESSAGE, message); // recipient only
      return message;
    }),
  );
}
