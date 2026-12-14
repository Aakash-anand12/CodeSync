import { afterEach, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { emitAck, sleep, startTestServer, waitFor } from './helpers.js';

const createRoom = async (url) => (await (await fetch(`${url}/api/rooms`, { method: 'POST' })).json()).roomId;

/** Records every event a socket receives, to prove what it did and did not get. */
const record = (socket) => {
  const events = [];
  socket.onAny((event, payload) => events.push({ event, payload }));
  return events;
};

describe('room chat and private messages', () => {
  let server;
  let roomId;
  let ada;
  let linus;
  let grace;
  let ids;

  const joinAs = async (socket, username, sessionId, room = roomId) => {
    const res = await emitAck(socket, 'room:join', { roomId: room, username, sessionId });
    assert.equal(res.ok, true, JSON.stringify(res.error));
    return res;
  };

  beforeEach(async () => {
    server = await startTestServer({ emptyRoomTtlMs: 200, cleanupIntervalMs: 50 });
    roomId = await createRoom(server.url);
    [ada, linus, grace] = await Promise.all([server.connect(), server.connect(), server.connect()]);
    ids = {
      ada: (await joinAs(ada, 'Ada', 'session-ada-0001')).self.id,
      linus: (await joinAs(linus, 'Linus', 'session-linus-001')).self.id,
      grace: (await joinAs(grace, 'Grace', 'session-grace-001')).self.id,
    };
  });
  afterEach(() => server.stop());

  /* ---------------- room chat ---------------- */

  it('room chat reaches everyone in the room with the real author', async () => {
    const toLinus = waitFor(linus, 'chat:message');
    const toGrace = waitFor(grace, 'chat:message');
    const res = await emitAck(ada, 'chat:send', { text: '  hello room  ', from: { id: ids.linus, username: 'Linus' } });
    assert.equal(res.ok, true);
    assert.equal(res.message.text, 'hello room');
    for (const msg of [await toLinus, await toGrace]) {
      assert.equal(msg.text, 'hello room');
      assert.equal(msg.from.id, ids.ada, 'author is set by the server, not the client');
      assert.equal(msg.from.username, 'Ada');
    }
  });

  it('room chat stays inside its room and is kept for people who join later', async () => {
    const otherRoom = await createRoom(server.url);
    const outsider = await server.connect();
    await joinAs(outsider, 'Outsider', 'session-out-0001', otherRoom);
    const outsiderEvents = record(outsider);

    await emitAck(ada, 'chat:send', { text: 'first' });
    await emitAck(linus, 'chat:send', { text: 'second' });
    await sleep(100);
    assert.equal(outsiderEvents.filter((e) => e.event === 'chat:message').length, 0);

    const late = await server.connect();
    const res = await joinAs(late, 'Late', 'session-late-0001');
    assert.deepEqual(res.roomMessages.map((m) => m.text), ['first', 'second']);
  });

  it('room chat rejects empty, too long and non-text messages, and senders outside a room', async () => {
    for (const text of ['', '   ', 'x'.repeat(501), 42, null, { a: 1 }]) {
      const res = await emitAck(ada, 'chat:send', { text });
      assert.equal(res.error.code, 'INVALID_MESSAGE', `text ${JSON.stringify(text)}`);
    }
    const stranger = await server.connect();
    assert.equal((await emitAck(stranger, 'chat:send', { text: 'hi' })).error.code, 'NOT_IN_ROOM');
  });

  /* ---------------- private messages ---------------- */

  it('a private message reaches only the recipient (and the sender via the reply)', async () => {
    const linusEvents = record(linus);
    const graceEvents = record(grace);
    const adaEvents = record(ada);

    const res = await emitAck(ada, 'private:send', { toId: ids.linus, text: 'secret for Linus' });
    assert.equal(res.ok, true);
    assert.equal(res.message.to.id, ids.linus);
    await sleep(150);

    const got = linusEvents.filter((e) => e.event === 'private:message');
    assert.equal(got.length, 1);
    assert.equal(got[0].payload.text, 'secret for Linus');
    assert.equal(got[0].payload.from.id, ids.ada);
    assert.equal(got[0].payload.from.username, 'Ada');

    const leaked = [...graceEvents, ...adaEvents].filter((e) => JSON.stringify(e.payload ?? '').includes('secret for Linus'));
    assert.deepEqual(leaked, [], 'nobody else received the text in any event');
    assert.equal(server.roomManager.roomMessages(roomId).length, 0, 'never added to room chat');
  });

  it('ignores any client attempt to set the sender (no impersonation)', async () => {
    const got = waitFor(linus, 'private:message');
    await emitAck(grace, 'private:send', {
      toId: ids.linus,
      text: 'trust me',
      from: { id: ids.ada, username: 'Ada', color: '#000000' },
      fromId: ids.ada,
      senderSocketId: ada.id,
    });
    const msg = await got;
    assert.equal(msg.from.id, ids.grace);
    assert.equal(msg.from.username, 'Grace');
  });

  it('rejects invalid recipients: garbage, socket ids, unknown ids and yourself', async () => {
    const cases = [
      [undefined, 'INVALID_RECIPIENT'],
      ['', 'INVALID_RECIPIENT'],
      ['Linus', 'INVALID_RECIPIENT'],
      [linus.id, 'INVALID_RECIPIENT'], // a raw socket id is never accepted
      [{ id: ids.linus }, 'INVALID_RECIPIENT'],
      [randomUUID(), 'RECIPIENT_NOT_FOUND'],
      [ids.ada, 'INVALID_RECIPIENT'], // yourself
    ];
    for (const [toId, code] of cases) {
      const res = await emitAck(ada, 'private:send', { toId, text: 'hi' });
      assert.equal(res.ok, false);
      assert.equal(res.error.code, code, `toId ${JSON.stringify(toId)}`);
    }
    assert.equal((await emitAck(ada, 'private:send', { toId: ids.linus, text: '   ' })).error.code, 'INVALID_MESSAGE');
  });

  it('cannot message someone in another room, even with their real id', async () => {
    const otherRoom = await createRoom(server.url);
    const outsider = await server.connect();
    const outsiderId = (await joinAs(outsider, 'Outsider', 'session-out-0002', otherRoom)).self.id;
    const outsiderEvents = record(outsider);

    const res = await emitAck(ada, 'private:send', { toId: outsiderId, text: 'cross-room' });
    assert.equal(res.error.code, 'RECIPIENT_NOT_FOUND');
    const back = await emitAck(outsider, 'private:send', { toId: ids.ada, text: 'cross-room back' });
    assert.equal(back.error.code, 'RECIPIENT_NOT_FOUND');
    await sleep(100);
    assert.equal(outsiderEvents.filter((e) => e.event === 'private:message').length, 0);
  });

  it('refuses sends from sockets that are not in a room', async () => {
    const stranger = await server.connect();
    assert.equal((await emitAck(stranger, 'private:send', { toId: ids.ada, text: 'hi' })).error.code, 'NOT_IN_ROOM');
  });

  it('refuses messages to a disconnected member, then works again once they reconnect', async () => {
    linus.disconnect();
    await sleep(100);
    const offline = await emitAck(ada, 'private:send', { toId: ids.linus, text: 'are you there?' });
    assert.equal(offline.error.code, 'RECIPIENT_OFFLINE');

    const back = await server.connect();
    const res = await joinAs(back, 'Linus', 'session-linus-001');
    assert.equal(res.self.id, ids.linus, 'same tab + same name keeps the same member id');
    const got = waitFor(back, 'private:message');
    assert.equal((await emitAck(ada, 'private:send', { toId: ids.linus, text: 'welcome back' })).ok, true);
    assert.equal((await got).text, 'welcome back');
  });

  it('gives a reconnecting member their own history, and nobody else’s', async () => {
    await emitAck(ada, 'private:send', { toId: ids.linus, text: 'ada->linus' });
    await emitAck(linus, 'private:send', { toId: ids.ada, text: 'linus->ada' });
    await emitAck(grace, 'private:send', { toId: ids.ada, text: 'grace->ada' });

    linus.disconnect();
    await sleep(100);
    const back = await server.connect();
    const res = await joinAs(back, 'Linus', 'session-linus-001');
    assert.deepEqual(res.privateMessages.map((m) => m.text), ['ada->linus', 'linus->ada']);
  });

  it('someone who takes a departed member’s name does not get their id or messages', async () => {
    await emitAck(ada, 'private:send', { toId: ids.linus, text: 'for the real Linus' });
    linus.disconnect();
    await sleep(100);

    const impostor = await server.connect();
    const res = await joinAs(impostor, 'Linus', 'session-impostor-1');
    assert.notEqual(res.self.id, ids.linus);
    assert.deepEqual(res.privateMessages, []);
    assert.equal((await emitAck(ada, 'private:send', { toId: ids.linus, text: 'x' })).error.code, 'RECIPIENT_OFFLINE');
  });

  it('a duplicated tab under a different name is a different person with no access', async () => {
    await emitAck(ada, 'private:send', { toId: ids.linus, text: 'private' });
    const dup = await server.connect();
    const res = await joinAs(dup, 'Not Linus', 'session-linus-001');
    assert.notEqual(res.self.id, ids.linus);
    assert.deepEqual(res.privateMessages, []);
  });

  it('rate-limits message floods', async () => {
    const results = [];
    for (let i = 0; i < 12; i += 1) results.push(await emitAck(ada, 'chat:send', { text: `msg ${i}` }));
    assert.ok(results.some((r) => r.error?.code === 'RATE_LIMITED'));
    assert.ok(results.slice(0, 8).every((r) => r.ok));
  });

  it('frees chat and private messages when the room is removed', async () => {
    await emitAck(ada, 'chat:send', { text: 'bye' });
    await emitAck(ada, 'private:send', { toId: ids.linus, text: 'bye' });
    [ada, linus, grace].forEach((s) => s.disconnect());
    await sleep(500);
    assert.equal(server.roomManager.hasRoom(roomId), false);
  });
});
