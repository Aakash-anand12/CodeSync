import { randomUUID } from 'node:crypto';
import { AppError, ErrorCodes } from '../utils/AppError.js';
import { generateRoomId } from '../utils/roomId.js';
import { PrivateMessageStore } from './privateMessageStore.js';

const MEMBER_COLORS = ['#f472b6', '#34d399', '#818cf8', '#fbbf24', '#38bdf8', '#fb7185', '#a78bfa', '#4ade80', '#f97316', '#2dd4bf'];

/**
 * Keeps every room in server memory (no database).
 *
 * room   = { id, createdAt, emptySince, members: Map<socketId, member>, identities, privateMessages, collab }
 *          (collab: the room's shared code document, see collab/roomDocument.js)
 * member = { id, socketId, sessionId, username, color, joinedAt }
 *
 * `member.id` is a random public id; socket ids and session ids never leave the server.
 * The same browser tab rejoining under the same name gets the same `member.id` back
 * (via `identities`), so its private conversations survive reconnects. Someone else
 * who later uses the same name gets a new id and cannot see those conversations.
 */
const MAX_IDENTITIES_PER_ROOM = 500;
export class RoomManager {
  constructor({
    maxUsersPerRoom = 20,
    maxRooms = 1000,
    emptyRoomTtlMs = 120_000,
    maxPrivateMessagesPerConversation = 100,
    maxRoomMessages = 100,
    now = () => Date.now(),
  } = {}) {
    this.rooms = new Map();
    this.socketRooms = new Map(); // socketId -> roomId, for fast lookups on disconnect
    this.maxUsersPerRoom = maxUsersPerRoom;
    this.maxRooms = maxRooms;
    this.emptyRoomTtlMs = emptyRoomTtlMs;
    this.maxPrivateMessagesPerConversation = maxPrivateMessagesPerConversation;
    this.maxRoomMessages = maxRoomMessages;
    this.now = now;
    this.cleanupTimer = null;
  }

  /* ---------- rooms ---------- */

  createRoom() {
    if (this.rooms.size >= this.maxRooms) {
      throw new AppError(ErrorCodes.SERVER_FULL, 'The server is busy. Please try again in a few minutes.', 503);
    }
    let id = generateRoomId();
    while (this.rooms.has(id)) id = generateRoomId();

    const createdAt = this.now();
    // A new room starts empty; it is kept for the grace period so the creator can join.
    const room = {
      id,
      createdAt,
      emptySince: createdAt,
      members: new Map(),
      identities: new Map(), // "sessionId|name" -> member id
      chat: [], // public room chat, newest last
      privateMessages: new PrivateMessageStore({ maxPerConversation: this.maxPrivateMessagesPerConversation, now: this.now }),
    };
    this.rooms.set(id, room);
    return this.toSummary(room);
  }

  hasRoom(roomId) {
    return this.rooms.has(roomId);
  }

  getRoomOrThrow(roomId) {
    const room = this.rooms.get(roomId);
    if (!room) throw new AppError(ErrorCodes.ROOM_NOT_FOUND, 'This room does not exist or has expired.', 404);
    return room;
  }

  getRoomSummary(roomId) {
    return this.toSummary(this.getRoomOrThrow(roomId));
  }

  deleteRoom(roomId) {
    const room = this.rooms.get(roomId);
    if (!room) return false;
    for (const socketId of room.members.keys()) this.socketRooms.delete(socketId);
    room.collab?.destroy();
    return this.rooms.delete(roomId);
  }

  get roomCount() {
    return this.rooms.size;
  }

  /* ---------- members ---------- */

  /**
   * Adds a socket to a room. Returns { room, member, replacedSocketId, previous }.
   *
   * Everything is validated before anything changes, so a failed join never
   * removes the socket from the room it is already in.
   * - replacedSocketId: an older connection of the same browser tab (same sessionId
   *   and same name) that this join replaces, e.g. after a network drop.
   * - previous: { roomId, member, isEmpty } if the socket was in a room before
   *   (possibly this same room), so callers can tell the old room.
   */
  joinRoom({ roomId, socketId, username, sessionId = null }) {
    const room = this.getRoomOrThrow(roomId);
    const wanted = username.toLocaleLowerCase();

    // A reconnect of the same tab, under the same name, replaces its stale connection.
    // A different name means a different person (for example a duplicated browser tab).
    let replacedSocketId = null;
    if (sessionId) {
      for (const [sid, m] of room.members) {
        if (sid !== socketId && m.sessionId === sessionId && m.username.toLocaleLowerCase() === wanted) {
          replacedSocketId = sid;
        }
      }
    }

    for (const [sid, m] of room.members) {
      if (sid === socketId || sid === replacedSocketId) continue;
      if (m.username.toLocaleLowerCase() === wanted) {
        throw new AppError(ErrorCodes.USERNAME_TAKEN, `Someone called "${username}" is already in this room. Pick another name.`, 409);
      }
    }

    const staying = room.members.size - (room.members.has(socketId) ? 1 : 0) - (replacedSocketId ? 1 : 0);
    if (staying >= this.maxUsersPerRoom) {
      throw new AppError(ErrorCodes.ROOM_FULL, `This room is full (${this.maxUsersPerRoom} people).`, 409);
    }

    // All checks passed: now change state.
    const previous = this.socketRooms.has(socketId) ? this.leaveRoom(socketId) : null;
    if (replacedSocketId) {
      room.members.delete(replacedSocketId);
      this.socketRooms.delete(replacedSocketId);
      room.collab?.removeSocket(replacedSocketId);
    }

    const member = {
      id: this.identityFor(room, sessionId, wanted),
      socketId,
      sessionId,
      username,
      color: this.pickColor(room),
      joinedAt: this.now(),
    };
    room.members.set(socketId, member);
    room.emptySince = null;
    this.socketRooms.set(socketId, room.id);
    return { room: this.toSummary(room), member: this.toPublicMember(member), replacedSocketId, previous };
  }

  /** Removes a socket from its room. Returns { roomId, member, isEmpty } or null if it was in no room. */
  leaveRoom(socketId) {
    const roomId = this.socketRooms.get(socketId);
    if (!roomId) return null;
    this.socketRooms.delete(socketId);

    const room = this.rooms.get(roomId);
    const member = room?.members.get(socketId);
    if (!room || !member) return null;

    room.members.delete(socketId);
    room.collab?.removeSocket(socketId); // its live cursors disappear for everyone else
    const isEmpty = room.members.size === 0;
    if (isEmpty) room.emptySince = this.now();
    return { roomId, member: this.toPublicMember(member), isEmpty };
  }

  /** Reuses the member id of the same tab + name, or makes a new one. */
  identityFor(room, sessionId, lowerName) {
    if (!sessionId) return randomUUID();
    const key = `${sessionId}|${lowerName}`;
    const existing = room.identities.get(key);
    if (existing) return existing;
    const id = randomUUID();
    if (room.identities.size < MAX_IDENTITIES_PER_ROOM) room.identities.set(key, id);
    return id;
  }

  /** The room and full member record for a connected socket, or null. Used to identify senders. */
  getMembership(socketId) {
    const roomId = this.socketRooms.get(socketId);
    const room = roomId ? this.rooms.get(roomId) : null;
    const member = room?.members.get(socketId);
    return member ? { room, member } : null;
  }

  /** An online member of this room with this public id, or null. */
  findOnlineMember(room, memberId) {
    for (const m of room.members.values()) if (m.id === memberId) return m;
    return null;
  }

  /** True if this public id ever belonged to someone in the room (used to say "offline" vs "not found"). */
  isKnownMemberId(room, memberId) {
    for (const id of room.identities.values()) if (id === memberId) return true;
    return false;
  }

  /** Adds a public room chat message. The author comes from server state, never from the client. */
  addRoomMessage(room, member, text) {
    const message = {
      id: randomUUID(),
      from: { id: member.id, username: member.username, color: member.color },
      text,
      at: this.now(),
    };
    room.chat.push(message);
    if (room.chat.length > this.maxRoomMessages) room.chat.splice(0, room.chat.length - this.maxRoomMessages);
    return message;
  }

  roomMessages(roomId) {
    return [...(this.rooms.get(roomId)?.chat ?? [])];
  }

  /** Private messages the member sent or received in this room. */
  privateMessagesFor(roomId, memberId) {
    return this.rooms.get(roomId)?.privateMessages.forMember(memberId) ?? [];
  }

  getRoomIdForSocket(socketId) {
    return this.socketRooms.get(socketId) ?? null;
  }

  listMembers(roomId) {
    const room = this.rooms.get(roomId);
    if (!room) return [];
    return [...room.members.values()].sort((a, b) => a.joinedAt - b.joinedAt).map((m) => this.toPublicMember(m));
  }

  pickColor(room) {
    const used = new Set([...room.members.values()].map((m) => m.color));
    return MEMBER_COLORS.find((c) => !used.has(c)) ?? MEMBER_COLORS[room.members.size % MEMBER_COLORS.length];
  }

  /* ---------- cleanup ---------- */

  /** Deletes rooms that have been empty for longer than the TTL. Returns the deleted ids. */
  cleanupEmptyRooms() {
    const now = this.now();
    const deleted = [];
    for (const room of this.rooms.values()) {
      if (room.members.size === 0 && room.emptySince !== null && now - room.emptySince >= this.emptyRoomTtlMs) {
        room.collab?.destroy(); // the shared code goes with the room
        this.rooms.delete(room.id);
        deleted.push(room.id);
      }
    }
    return deleted;
  }

  startCleanup(intervalMs, onDeleted) {
    this.stopCleanup();
    this.cleanupTimer = setInterval(() => {
      const deleted = this.cleanupEmptyRooms();
      if (deleted.length) onDeleted?.(deleted);
    }, intervalMs);
    this.cleanupTimer.unref(); // never keep the process alive just for cleanup
  }

  stopCleanup() {
    if (this.cleanupTimer) clearInterval(this.cleanupTimer);
    this.cleanupTimer = null;
  }

  /** Server shutdown: stops timers and frees every room's shared document. */
  shutdown() {
    this.stopCleanup();
    for (const room of this.rooms.values()) room.collab?.destroy();
  }

  /* ---------- shapes sent to clients ---------- */

  toSummary(room) {
    return { roomId: room.id, userCount: room.members.size, createdAt: room.createdAt };
  }

  toPublicMember({ id, username, color, joinedAt }) {
    return { id, username, color, joinedAt };
  }
}
