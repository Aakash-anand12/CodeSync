import { EVENTS } from './events.js';
import { toClientError } from '../utils/AppError.js';
import { sanitizeSessionId, validateRoomId, validateUsername } from '../utils/validation.js';

const noop = () => {};

/** Registers room events for one connected socket. */
export function registerRoomHandlers(io, socket, roomManager) {
  const broadcastMembers = (roomId) => io.to(roomId).emit(EVENTS.MEMBERS, roomManager.listMembers(roomId));

  const leaveCurrentRoom = (reason) => {
    const result = roomManager.leaveRoom(socket.id);
    if (!result) return null;
    socket.leave(result.roomId);
    socket.to(result.roomId).emit(EVENTS.USER_LEFT, { member: result.member, reason });
    broadcastMembers(result.roomId);
    if (result.isEmpty) console.log(`[rooms] ${result.roomId} is empty, it will be removed if nobody joins soon`);
    return result;
  };

  socket.on(EVENTS.JOIN, (payload, ack) => {
    const reply = typeof ack === 'function' ? ack : noop;
    try {
      const roomId = validateRoomId(payload?.roomId);
      const username = validateUsername(payload?.username);
      const sessionId = sanitizeSessionId(payload?.sessionId);

      // Throws before changing anything if the join is not allowed.
      const { room, member, replacedSocketId, previous } = roomManager.joinRoom({
        roomId,
        socketId: socket.id,
        username,
        sessionId,
      });

      // Switched from another room: tell that room this person left.
      if (previous && previous.roomId !== roomId) {
        socket.leave(previous.roomId);
        socket.to(previous.roomId).emit(EVENTS.USER_LEFT, { member: previous.member, reason: 'left' });
        broadcastMembers(previous.roomId);
      }

      // Same tab reconnecting: drop the stale connection quietly.
      if (replacedSocketId) {
        const stale = io.sockets.sockets.get(replacedSocketId);
        stale?.leave(roomId);
        stale?.disconnect(true);
      }

      socket.join(roomId);
      const members = roomManager.listMembers(roomId);
      reply({
        ok: true,
        room: { ...room, userCount: members.length },
        self: member,
        members,
        roomMessages: roomManager.roomMessages(roomId),
        // Only this member's own conversations, never anyone else's.
        privateMessages: roomManager.privateMessagesFor(roomId, member.id),
      });

      // Only announce people who are new to the room, not reconnects or repeated joins.
      const isNewArrival = !replacedSocketId && previous?.roomId !== roomId;
      if (isNewArrival) socket.to(roomId).emit(EVENTS.USER_JOINED, { member });
      socket.to(roomId).emit(EVENTS.MEMBERS, members);
    } catch (err) {
      if (!err?.code) console.error('[socket] join failed:', err);
      reply({ ok: false, error: toClientError(err) });
    }
  });

  socket.on(EVENTS.LEAVE, (...args) => {
    // Accept both emit('room:leave', ack) and emit('room:leave', payload, ack).
    const reply = args.find((arg) => typeof arg === 'function') ?? noop;
    try {
      leaveCurrentRoom('left');
      reply({ ok: true });
    } catch (err) {
      console.error('[socket] leave failed:', err);
      reply({ ok: false, error: toClientError(err) });
    }
  });

  socket.on('disconnect', () => {
    try {
      leaveCurrentRoom('disconnected');
    } catch (err) {
      console.error('[socket] disconnect cleanup failed:', err);
    }
  });
}
