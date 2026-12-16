import { COLLAB_EVENTS, RoomDocument } from '../collab/roomDocument.js';
import { TokenBucket } from '../utils/rateLimiter.js';

const asBytes = (data) => (data instanceof Uint8Array ? data : data instanceof ArrayBuffer ? new Uint8Array(data) : null);

/** The room's shared document, created the first time someone in the room uses it. */
export function getRoomDocument(io, room) {
  if (!room.collab) {
    room.collab = new RoomDocument(room.id, (target, event, payload) => {
      if (target.to) io.to(target.to).emit(event, payload);
      else if (target.except) io.to(room.id).except(target.except).emit(event, payload);
      else io.to(room.id).emit(event, payload);
    });
  }
  return room.collab;
}

/**
 * Real-time editing for one socket: Yjs document sync and awareness (live cursors).
 * Only members of a room can read or change that room's document; the room comes from
 * the server's membership record, never from the client.
 */
export function registerCollabHandlers(io, socket, roomManager) {
  // Generous limits: typing sends one update per keystroke. Over the limit, updates are
  // dropped and the client is asked to sync again, so nothing is lost for good.
  const syncLimiter = new TokenBucket(600, 10_000);
  const awarenessLimiter = new TokenBucket(300, 10_000);
  let resyncAsked = false;

  socket.on(COLLAB_EVENTS.SYNC, (payload) => {
    const membership = roomManager.getMembership(socket.id);
    const data = asBytes(payload);
    if (!membership || !data) return;
    if (!syncLimiter.take()) {
      if (!resyncAsked) {
        resyncAsked = true;
        setTimeout(() => {
          resyncAsked = false;
          socket.emit(COLLAB_EVENTS.RESYNC);
        }, 1_000);
      }
      return;
    }
    try {
      getRoomDocument(io, membership.room).handleSync(socket.id, data);
    } catch {
      // Malformed message: ignore it. Nothing in the document has changed.
    }
  });

  socket.on(COLLAB_EVENTS.AWARENESS, (payload) => {
    const membership = roomManager.getMembership(socket.id);
    const data = asBytes(payload);
    if (!membership || !data || !awarenessLimiter.take()) return;
    try {
      getRoomDocument(io, membership.room).handleAwareness(socket.id, membership.member, data);
    } catch {
      // Malformed cursor update: ignore it.
    }
  });
}
