import { afterEach, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { emitAck, sleep, startTestServer, waitFor, waitForMatch } from './helpers.js';

const createRoom = async (url) => (await (await fetch(`${url}/api/rooms`, { method: 'POST' })).json()).roomId;

describe('Socket.IO rooms', () => {
  let server;
  beforeEach(async () => {
    server = await startTestServer({ emptyRoomTtlMs: 200, cleanupIntervalMs: 50 });
  });
  afterEach(() => server.stop());

  it('joins an existing room with a username', async () => {
    const roomId = await createRoom(server.url);
    const ada = await server.connect();
    const res = await emitAck(ada, 'room:join', { roomId, username: 'Ada' });
    assert.equal(res.ok, true);
    assert.equal(res.room.roomId, roomId);
    assert.equal(res.self.username, 'Ada');
    assert.deepEqual(res.members.map((m) => m.username), ['Ada']);
  });

  it('tracks multiple users with different names and broadcasts joins', async () => {
    const roomId = await createRoom(server.url);
    const [ada, linus, grace] = await Promise.all([server.connect(), server.connect(), server.connect()]);
    await emitAck(ada, 'room:join', { roomId, username: 'Ada' });

    const joined = waitFor(ada, 'room:user-joined');
    const members = waitForMatch(ada, 'room:members', (list) => list.length === 2);
    await emitAck(linus, 'room:join', { roomId, username: 'Linus' });
    assert.equal((await joined).member.username, 'Linus');
    assert.deepEqual((await members).map((m) => m.username), ['Ada', 'Linus']);

    const res = await emitAck(grace, 'room:join', { roomId, username: 'Grace' });
    assert.deepEqual(res.members.map((m) => m.username), ['Ada', 'Linus', 'Grace']);
    assert.equal(new Set(res.members.map((m) => m.color)).size, 3, 'everyone gets a different colour');
  });

  it('keeps rooms separate', async () => {
    const [roomA, roomB] = await Promise.all([createRoom(server.url), createRoom(server.url)]);
    const [ada, linus] = await Promise.all([server.connect(), server.connect()]);
    await emitAck(ada, 'room:join', { roomId: roomA, username: 'Ada' });
    let leaked = false;
    ada.on('room:user-joined', () => {
      leaked = true;
    });
    const res = await emitAck(linus, 'room:join', { roomId: roomB, username: 'Linus' });
    assert.deepEqual(res.members.map((m) => m.username), ['Linus']);
    await sleep(100);
    assert.equal(leaked, false, 'room A must not hear about room B');
  });

  it('rejects bad joins with clear error codes', async () => {
    const roomId = await createRoom(server.url);
    const [a, b] = await Promise.all([server.connect(), server.connect()]);
    assert.equal((await emitAck(a, 'room:join', { roomId: 'zzzzzz', username: 'Ada' })).error.code, 'ROOM_NOT_FOUND');
    assert.equal((await emitAck(a, 'room:join', { roomId: '../etc', username: 'Ada' })).error.code, 'INVALID_ROOM_ID');
    assert.equal((await emitAck(a, 'room:join', { roomId, username: '' })).error.code, 'INVALID_USERNAME');
    assert.equal((await emitAck(a, 'room:join', { roomId })).error.code, 'INVALID_USERNAME');
    await emitAck(a, 'room:join', { roomId, username: 'Ada' });
    assert.equal((await emitAck(b, 'room:join', { roomId, username: 'ADA' })).error.code, 'USERNAME_TAKEN');
  });

  it('survives a join without an acknowledgement callback', async () => {
    const roomId = await createRoom(server.url);
    const a = await server.connect();
    a.emit('room:join', { roomId, username: 'Ada' });
    a.emit('room:join', null);
    await sleep(100);
    assert.equal(a.connected, true);
  });

  it('broadcasts leaves when a user disconnects and updates the members list', async () => {
    const roomId = await createRoom(server.url);
    const [ada, linus] = await Promise.all([server.connect(), server.connect()]);
    await emitAck(ada, 'room:join', { roomId, username: 'Ada' });
    await emitAck(linus, 'room:join', { roomId, username: 'Linus' });

    const left = waitFor(ada, 'room:user-left');
    const members = waitForMatch(ada, 'room:members', (list) => list.length === 1);
    linus.disconnect();
    const event = await left;
    assert.equal(event.member.username, 'Linus');
    assert.equal(event.reason, 'disconnected');
    assert.deepEqual((await members).map((m) => m.username), ['Ada']);
  });

  it('broadcasts an explicit leave', async () => {
    const roomId = await createRoom(server.url);
    const [ada, linus] = await Promise.all([server.connect(), server.connect()]);
    await emitAck(ada, 'room:join', { roomId, username: 'Ada' });
    await emitAck(linus, 'room:join', { roomId, username: 'Linus' });
    const left = waitFor(ada, 'room:user-left');
    assert.equal((await emitAck(linus, 'room:leave')).ok, true);
    assert.equal((await left).reason, 'left');
  });

  it('replaces a stale connection when the same tab reconnects', async () => {
    const roomId = await createRoom(server.url);
    const [ada, oldTab, newTab] = await Promise.all([server.connect(), server.connect(), server.connect()]);
    await emitAck(ada, 'room:join', { roomId, username: 'Ada' });
    await emitAck(oldTab, 'room:join', { roomId, username: 'Linus', sessionId: 'tab-abcdef12' });
    const res = await emitAck(newTab, 'room:join', { roomId, username: 'Linus', sessionId: 'tab-abcdef12' });
    assert.equal(res.ok, true);
    assert.deepEqual(res.members.map((m) => m.username), ['Ada', 'Linus']);
    await sleep(50);
    assert.equal(oldTab.connected, false, 'stale socket is dropped');
  });

  it('removes empty rooms after the grace period, but not busy ones', async () => {
    const [emptyRoom, busyRoom, neverJoined] = await Promise.all([
      createRoom(server.url),
      createRoom(server.url),
      createRoom(server.url),
    ]);
    const [ada, linus] = await Promise.all([server.connect(), server.connect()]);
    await emitAck(ada, 'room:join', { roomId: emptyRoom, username: 'Ada' });
    await emitAck(linus, 'room:join', { roomId: busyRoom, username: 'Linus' });
    ada.disconnect();

    await sleep(30);
    assert.equal(server.roomManager.hasRoom(emptyRoom), true, 'kept during the grace period');
    await sleep(400);
    assert.equal(server.roomManager.hasRoom(emptyRoom), false);
    assert.equal(server.roomManager.hasRoom(neverJoined), false);
    assert.equal(server.roomManager.hasRoom(busyRoom), true);

    const res = await fetch(`${server.url}/api/rooms/${emptyRoom}`);
    assert.equal(res.status, 404);
  });

  it('keeps everyone in place when a join fails part-way', async () => {
    const roomId = await createRoom(server.url);
    const [ada, linus] = await Promise.all([server.connect(), server.connect()]);
    await emitAck(ada, 'room:join', { roomId, username: 'Ada' });
    await emitAck(linus, 'room:join', { roomId, username: 'Linus' });
    assert.equal((await emitAck(ada, 'room:join', { roomId, username: 'Linus' })).error.code, 'USERNAME_TAKEN');
    assert.equal((await emitAck(ada, 'room:join', { roomId: 'zzzzzz', username: 'Ada' })).error.code, 'ROOM_NOT_FOUND');
    assert.deepEqual(server.roomManager.listMembers(roomId).map((m) => m.username), ['Ada', 'Linus']);
  });

  it('tells the old room when someone switches rooms', async () => {
    const [roomA, roomB] = await Promise.all([createRoom(server.url), createRoom(server.url)]);
    const [ada, linus] = await Promise.all([server.connect(), server.connect()]);
    await emitAck(ada, 'room:join', { roomId: roomA, username: 'Ada' });
    await emitAck(linus, 'room:join', { roomId: roomA, username: 'Linus' });
    const left = waitFor(ada, 'room:user-left');
    const res = await emitAck(linus, 'room:join', { roomId: roomB, username: 'Linus' });
    assert.equal(res.ok, true);
    assert.equal((await left).member.username, 'Linus');
    assert.deepEqual(server.roomManager.listMembers(roomA).map((m) => m.username), ['Ada']);
  });

  it('announces each person once, even if their client joins twice', async () => {
    const roomId = await createRoom(server.url);
    const [ada, linus] = await Promise.all([server.connect(), server.connect()]);
    await emitAck(ada, 'room:join', { roomId, username: 'Ada' });
    let joined = 0;
    ada.on('room:user-joined', () => {
      joined += 1;
    });
    await emitAck(linus, 'room:join', { roomId, username: 'Linus' });
    await emitAck(linus, 'room:join', { roomId, username: 'Linus' });
    await sleep(100);
    assert.equal(joined, 1);
    assert.equal(server.roomManager.listMembers(roomId).length, 2);
  });

  it('does not kick the original tab when a duplicated tab joins under another name', async () => {
    const roomId = await createRoom(server.url);
    const [original, duplicate] = await Promise.all([server.connect(), server.connect()]);
    await emitAck(original, 'room:join', { roomId, username: 'Ada', sessionId: 'copied-tab-0001' });
    const res = await emitAck(duplicate, 'room:join', { roomId, username: 'Linus', sessionId: 'copied-tab-0001' });
    assert.equal(res.ok, true);
    await sleep(100);
    assert.equal(original.connected, true);
    assert.deepEqual(res.members.map((m) => m.username), ['Ada', 'Linus']);
  });

  it('refuses a join when the room is full', async () => {
    await server.stop();
    server = await startTestServer({ maxUsersPerRoom: 2 });
    const roomId = await createRoom(server.url);
    const [a, b, c] = await Promise.all([server.connect(), server.connect(), server.connect()]);
    await emitAck(a, 'room:join', { roomId, username: 'Ada' });
    await emitAck(b, 'room:join', { roomId, username: 'Linus' });
    assert.equal((await emitAck(c, 'room:join', { roomId, username: 'Grace' })).error.code, 'ROOM_FULL');
  });

  it('keeps every member list accurate through many joins and leaves', async () => {
    const roomId = await createRoom(server.url);
    const sockets = await Promise.all(Array.from({ length: 12 }, () => server.connect()));
    const latest = new Map();
    sockets.forEach((s) => s.on('room:members', (list) => latest.set(s, list)));
    for (let i = 0; i < sockets.length; i += 1) await emitAck(sockets[i], 'room:join', { roomId, username: `User ${i}` });
    for (const i of [1, 4, 5, 8, 11]) sockets[i].disconnect();
    await sleep(300);

    const expected = server.roomManager.listMembers(roomId).map((m) => m.username).sort();
    assert.deepEqual(expected, ['User 0', 'User 10', 'User 2', 'User 3', 'User 6', 'User 7', 'User 9']);
    for (const i of [0, 2, 3, 6, 7, 9, 10]) {
      assert.deepEqual(latest.get(sockets[i]).map((m) => m.username).sort(), expected, `client ${i} is out of date`);
    }
  });

  it('frees all memory for a room once everyone has gone and the grace period ends', async () => {
    const roomId = await createRoom(server.url);
    const sockets = await Promise.all([server.connect(), server.connect(), server.connect()]);
    for (let i = 0; i < 3; i += 1) await emitAck(sockets[i], 'room:join', { roomId, username: `User ${i}` });
    sockets.forEach((s) => s.disconnect());
    await sleep(500);
    assert.equal(server.roomManager.hasRoom(roomId), false);
    assert.equal(server.roomManager.socketRooms.size, 0);
  });
});

