import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { RoomManager } from '../src/services/roomManager.js';
import { ROOM_ID_PATTERN, generateRoomId } from '../src/utils/roomId.js';
import { validateRoomId, validateUsername } from '../src/utils/validation.js';

describe('room ids', () => {
  it('are 6 readable characters and almost never repeat', () => {
    // 32^6 possible ids: in 5000 draws a repeat is rare but possible (about 1%), and
    // createRoom() retries on a repeat, so only the rate is checked here.
    const ids = new Set();
    for (let i = 0; i < 5000; i += 1) {
      const id = generateRoomId();
      assert.match(id, ROOM_ID_PATTERN);
      ids.add(id);
    }
    assert.ok(ids.size >= 4990, `${5000 - ids.size} repeats`);
  });
});

describe('validation', () => {
  it('normalises good input', () => {
    assert.equal(validateRoomId('  X7K2P9 '), 'x7k2p9');
    assert.equal(validateUsername('  Ada   Lovelace '), 'Ada Lovelace');
    assert.equal(validateUsername('Jürgen_2'), 'Jürgen_2');
  });

  it('rejects bad input with safe error codes', () => {
    for (const bad of ['', 'abc', 'toolongid', 'x7k2p!', null, 42, 'x7k2p0']) {
      assert.throws(() => validateRoomId(bad), { code: 'INVALID_ROOM_ID' });
    }
    for (const bad of ['', 'A', 'x'.repeat(21), '<script>', 'a/b', null, {}]) {
      assert.throws(() => validateUsername(bad), { code: 'INVALID_USERNAME' });
    }
  });
});

describe('RoomManager', () => {
  it('creates multiple distinct rooms', () => {
    const rm = new RoomManager();
    const a = rm.createRoom();
    const b = rm.createRoom();
    const c = rm.createRoom();
    assert.equal(new Set([a.roomId, b.roomId, c.roomId]).size, 3);
    assert.equal(rm.roomCount, 3);
    assert.equal(a.userCount, 0);
  });

  it('tracks members, assigns distinct colours and hides socket ids', () => {
    const rm = new RoomManager();
    const { roomId } = rm.createRoom();
    const ada = rm.joinRoom({ roomId, socketId: 's1', username: 'Ada' });
    const linus = rm.joinRoom({ roomId, socketId: 's2', username: 'Linus' });
    const members = rm.listMembers(roomId);
    assert.deepEqual(members.map((m) => m.username), ['Ada', 'Linus']);
    assert.notEqual(ada.member.color, linus.member.color);
    assert.ok(members.every((m) => !('socketId' in m) && !('sessionId' in m)));
  });

  it('rejects unknown rooms, duplicate names and full rooms', () => {
    const rm = new RoomManager({ maxUsersPerRoom: 2 });
    const { roomId } = rm.createRoom();
    assert.throws(() => rm.joinRoom({ roomId: 'zzzzzz', socketId: 's1', username: 'Ada' }), { code: 'ROOM_NOT_FOUND' });
    rm.joinRoom({ roomId, socketId: 's1', username: 'Ada' });
    assert.throws(() => rm.joinRoom({ roomId, socketId: 's2', username: 'ada' }), { code: 'USERNAME_TAKEN' });
    rm.joinRoom({ roomId, socketId: 's2', username: 'Linus' });
    assert.throws(() => rm.joinRoom({ roomId, socketId: 's3', username: 'Grace' }), { code: 'ROOM_FULL' });
  });

  it('lets the same tab reconnect with the same name', () => {
    const rm = new RoomManager();
    const { roomId } = rm.createRoom();
    rm.joinRoom({ roomId, socketId: 'old', username: 'Ada', sessionId: 'tab-12345678' });
    const again = rm.joinRoom({ roomId, socketId: 'new', username: 'Ada', sessionId: 'tab-12345678' });
    assert.equal(again.replacedSocketId, 'old');
    assert.equal(rm.listMembers(roomId).length, 1);
    assert.equal(rm.leaveRoom('old'), null); // the stale socket no longer counts
  });

  it('removes empty rooms only after the grace period', () => {
    let now = 1_000;
    const rm = new RoomManager({ emptyRoomTtlMs: 60_000, now: () => now });
    const { roomId } = rm.createRoom();
    const other = rm.createRoom();
    rm.joinRoom({ roomId: other.roomId, socketId: 's9', username: 'Busy' });

    rm.joinRoom({ roomId, socketId: 's1', username: 'Ada' });
    const left = rm.leaveRoom('s1');
    assert.equal(left.isEmpty, true);

    now += 59_000;
    assert.deepEqual(rm.cleanupEmptyRooms(), []);
    now += 1_000;
    assert.deepEqual(rm.cleanupEmptyRooms(), [roomId]);
    assert.equal(rm.hasRoom(roomId), false);
    assert.equal(rm.hasRoom(other.roomId), true, 'rooms with people are never removed');
  });

  it('cancels removal when someone joins during the grace period', () => {
    let now = 0;
    const rm = new RoomManager({ emptyRoomTtlMs: 10_000, now: () => now });
    const { roomId } = rm.createRoom();
    now = 5_000;
    rm.joinRoom({ roomId, socketId: 's1', username: 'Ada' });
    now = 50_000;
    assert.deepEqual(rm.cleanupEmptyRooms(), []);
  });

  it('refuses new rooms past the limit', () => {
    const rm = new RoomManager({ maxRooms: 2 });
    rm.createRoom();
    rm.createRoom();
    assert.throws(() => rm.createRoom(), { code: 'SERVER_FULL' });
  });
});

describe('RoomManager: joins never half-apply', () => {
  it('keeps a member in place when re-joining with a taken name fails', () => {
    const rm = new RoomManager();
    const { roomId } = rm.createRoom();
    rm.joinRoom({ roomId, socketId: 's1', username: 'Ada' });
    rm.joinRoom({ roomId, socketId: 's2', username: 'Linus' });
    assert.throws(() => rm.joinRoom({ roomId, socketId: 's1', username: 'Linus' }), { code: 'USERNAME_TAKEN' });
    assert.deepEqual(rm.listMembers(roomId).map((m) => m.username), ['Ada', 'Linus']);
    assert.equal(rm.getRoomIdForSocket('s1'), roomId);
  });

  it('keeps a member in their room when switching to a missing room fails', () => {
    const rm = new RoomManager();
    const { roomId } = rm.createRoom();
    rm.joinRoom({ roomId, socketId: 's1', username: 'Ada' });
    assert.throws(() => rm.joinRoom({ roomId: 'zzzzzz', socketId: 's1', username: 'Ada' }), { code: 'ROOM_NOT_FOUND' });
    assert.equal(rm.getRoomIdForSocket('s1'), roomId);
  });

  it('reports the previous room when a socket switches rooms', () => {
    const rm = new RoomManager();
    const a = rm.createRoom();
    const b = rm.createRoom();
    rm.joinRoom({ roomId: a.roomId, socketId: 's1', username: 'Ada' });
    const res = rm.joinRoom({ roomId: b.roomId, socketId: 's1', username: 'Ada' });
    assert.equal(res.previous.roomId, a.roomId);
    assert.equal(res.previous.isEmpty, true);
    assert.equal(rm.listMembers(a.roomId).length, 0);
    assert.equal(rm.listMembers(b.roomId).length, 1);
  });

  it('does not let a duplicated tab with a different name replace the original', () => {
    const rm = new RoomManager();
    const { roomId } = rm.createRoom();
    rm.joinRoom({ roomId, socketId: 's1', username: 'Ada', sessionId: 'same-tab-1234' });
    const res = rm.joinRoom({ roomId, socketId: 's2', username: 'Linus', sessionId: 'same-tab-1234' });
    assert.equal(res.replacedSocketId, null);
    assert.deepEqual(rm.listMembers(roomId).map((m) => m.username), ['Ada', 'Linus']);
  });

  it('counts a reconnecting tab correctly when the room is full', () => {
    const rm = new RoomManager({ maxUsersPerRoom: 2 });
    const { roomId } = rm.createRoom();
    rm.joinRoom({ roomId, socketId: 's1', username: 'Ada', sessionId: 'tab-aaaaaaaa' });
    rm.joinRoom({ roomId, socketId: 's2', username: 'Linus' });
    const res = rm.joinRoom({ roomId, socketId: 's3', username: 'Ada', sessionId: 'tab-aaaaaaaa' });
    assert.equal(res.replacedSocketId, 's1');
    assert.equal(rm.listMembers(roomId).length, 2);
  });

  it('leaves no socket index entries behind (no memory leak)', () => {
    let now = 0;
    const rm = new RoomManager({ emptyRoomTtlMs: 1000, now: () => now });
    for (let r = 0; r < 20; r += 1) {
      const { roomId } = rm.createRoom();
      for (let u = 0; u < 5; u += 1) rm.joinRoom({ roomId, socketId: `s${r}-${u}`, username: `User ${u}` });
      for (let u = 0; u < 5; u += 1) rm.leaveRoom(`s${r}-${u}`);
    }
    assert.equal(rm.socketRooms.size, 0);
    now = 5000;
    assert.equal(rm.cleanupEmptyRooms().length, 20);
    assert.equal(rm.roomCount, 0);
  });
});

describe('PrivateMessageStore', async () => {
  const { PrivateMessageStore } = await import('../src/services/privateMessageStore.js');
  const a = { id: 'a', username: 'A', color: '#fff' };
  const b = { id: 'b', username: 'B', color: '#fff' };
  const c = { id: 'c', username: 'C', color: '#fff' };

  it('keeps conversations apart and caps each one', () => {
    let t = 0;
    const store = new PrivateMessageStore({ maxPerConversation: 3, now: () => (t += 1) });
    for (let i = 0; i < 5; i += 1) store.add({ from: a, to: b, text: `ab${i}` });
    store.add({ from: c, to: b, text: 'cb' });
    assert.deepEqual(store.forMember('a').map((m) => m.text), ['ab2', 'ab3', 'ab4']);
    assert.deepEqual(store.forMember('c').map((m) => m.text), ['cb']);
    assert.equal(store.forMember('b').length, 4);
    assert.equal(store.size, 4);
  });
});
