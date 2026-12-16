import { afterEach, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import * as encoding from 'lib0/encoding';
import { emitAck, sleep, startTestServer } from './helpers.js';
import { createYjsClient, until } from './yjsClient.js';
import { CODE_TEMPLATES } from '../src/collab/templates.js';

const createRoom = async (url) => (await (await fetch(`${url}/api/rooms`, { method: 'POST' })).json()).roomId;

/** Builds an awareness update by hand, to send things a normal client never would. */
const rawAwareness = (entries) => {
  const e = encoding.createEncoder();
  encoding.writeVarUint(e, entries.length);
  for (const { clientID, clock, state } of entries) {
    encoding.writeVarUint(e, clientID);
    encoding.writeVarUint(e, clock);
    encoding.writeVarString(e, JSON.stringify(state));
  }
  return encoding.toUint8Array(e);
};

describe('real-time editing (Yjs over Socket.IO)', () => {
  let server;
  let roomId;
  const clients = [];

  const member = async (username, room = roomId, sessionId = `session-${username.toLowerCase()}-0001`) => {
    const socket = await server.connect();
    const res = await emitAck(socket, 'room:join', { roomId: room, username, sessionId });
    assert.equal(res.ok, true, JSON.stringify(res.error));
    const client = createYjsClient(socket);
    clients.push(client);
    client.self = res.self;
    client.start();
    await until(() => client.syncedCount > 0, 2000, `${username} synced`);
    return client;
  };

  beforeEach(async () => {
    server = await startTestServer({ emptyRoomTtlMs: 100, cleanupIntervalMs: 30 });
    roomId = await createRoom(server.url);
  });
  afterEach(async () => {
    clients.splice(0).forEach((c) => c.destroy());
    await server.stop();
  });

  it('gives a new member the room code, seeded once with every language template', async () => {
    const ada = await member('Ada');
    for (const [lang, template] of Object.entries(CODE_TEMPLATES)) assert.equal(ada.code(lang), template);
    assert.equal(ada.doc.getMap('settings').get('language'), 'javascript');
    const linus = await member('Linus');
    assert.equal(linus.code('python'), CODE_TEMPLATES.python, 'the template is not inserted twice');
  });

  it('sends one member’s edit to the other', async () => {
    const ada = await member('Ada');
    const linus = await member('Linus');
    ada.text().insert(0, '// hi from Ada\n');
    await until(() => linus.code() === ada.code(), 2000, 'Linus gets the edit');
    assert.ok(linus.code().startsWith('// hi from Ada\n'));
  });

  it('merges simultaneous edits at different positions without losing either', async () => {
    const ada = await member('Ada');
    const linus = await member('Linus');
    const end = ada.code().length;
    ada.text().insert(0, 'A_START\n');
    linus.text().insert(end, 'L_END\n'); // sent before either has seen the other's edit
    await until(() => ada.code() === linus.code() && ada.code().includes('L_END') && linus.code().includes('A_START'), 2000, 'both edits merged');
    assert.ok(ada.code().startsWith('A_START\n') && ada.code().endsWith('L_END\n'));
    assert.equal(server.roomManager.rooms.get(roomId).collab.getCode('javascript'), ada.code(), 'server copy matches');
  });

  it('shares the selected language', async () => {
    const ada = await member('Ada');
    const linus = await member('Linus');
    ada.doc.getMap('settings').set('language', 'python');
    await until(() => linus.doc.getMap('settings').get('language') === 'python', 2000, 'language synced');
  });

  it('keeps rooms isolated: edits and cursors never reach another room', async () => {
    const otherRoom = await createRoom(server.url);
    const ada = await member('Ada');
    const grace = await member('Grace', otherRoom);
    const before = grace.received.sync;
    ada.text().insert(0, 'SECRET_ROOM_1\n');
    ada.awareness.setLocalStateField('selection', { anchor: null, head: null });
    await sleep(200);
    assert.equal(grace.received.sync, before, 'no sync message reached the other room');
    assert.equal(grace.received.awareness, 0, 'no cursor reached the other room');
    assert.ok(!grace.code().includes('SECRET_ROOM_1'));
    assert.ok(!server.roomManager.rooms.get(otherRoom).collab.getCode('javascript').includes('SECRET_ROOM_1'));
  });

  it('ignores sockets that have not joined a room', async () => {
    const ada = await member('Ada');
    const stranger = createYjsClient(await server.connect());
    clients.push(stranger);
    stranger.start();
    stranger.text().insert(0, 'HACKED');
    stranger.socket.emit('yjs:awareness', rawAwareness([{ clientID: 7, clock: 1, state: { user: { name: 'Ada' } } }]));
    await sleep(200);
    assert.equal(stranger.received.sync, 0, 'the stranger gets no document data');
    assert.equal(stranger.received.awareness, 0);
    assert.ok(!ada.code().includes('HACKED'));
    assert.equal(ada.awareness.getStates().has(7), false);
  });

  it('shows cursors with the server’s name and colour, not what the client claims', async () => {
    const ada = await member('Ada');
    const linus = await member('Linus');
    linus.awareness.setLocalState({ user: { name: 'Ada', color: '#000000', id: ada.self.id }, selection: { anchor: 1, head: 2 }, extra: 'x'.repeat(10) });
    await until(() => ada.awareness.getStates().get(linus.doc.clientID)?.user, 2000, 'Ada sees Linus');
    const state = ada.awareness.getStates().get(linus.doc.clientID);
    assert.deepEqual(state.user, { id: linus.self.id, name: 'Linus', color: linus.self.color });
    assert.deepEqual(state.selection, { anchor: 1, head: 2 });
    assert.equal(state.extra, undefined, 'unknown fields are dropped');
  });

  it('does not let one member take over another member’s cursor id', async () => {
    const ada = await member('Ada');
    const linus = await member('Linus');
    ada.awareness.setLocalStateField('selection', { anchor: 0, head: 0 });
    await until(() => linus.awareness.getStates().get(ada.doc.clientID), 2000, 'Linus sees Ada');
    linus.socket.emit('yjs:awareness', rawAwareness([{ clientID: ada.doc.clientID, clock: 999, state: { selection: { anchor: 5, head: 5 } } }]));
    await sleep(200);
    const seen = server.roomManager.rooms.get(roomId).collab.awareness.getStates().get(ada.doc.clientID);
    assert.equal(seen.user.name, 'Ada');
    assert.deepEqual(seen.selection, { anchor: 0, head: 0 });
  });

  it('removes a member’s cursor for everyone when they disconnect or leave', async () => {
    const ada = await member('Ada');
    const linus = await member('Linus');
    const grace = await member('Grace');
    linus.awareness.setLocalStateField('selection', { anchor: 0, head: 0 });
    grace.awareness.setLocalStateField('selection', { anchor: 0, head: 0 });
    await until(() => ada.awareness.getStates().has(linus.doc.clientID) && ada.awareness.getStates().has(grace.doc.clientID), 2000, 'cursors visible');
    linus.socket.disconnect();
    await until(() => !ada.awareness.getStates().has(linus.doc.clientID), 2000, 'Linus cursor removed');
    await emitAck(grace.socket, 'room:leave');
    await until(() => !ada.awareness.getStates().has(grace.doc.clientID), 2000, 'Grace cursor removed');
  });

  it('merges edits made while offline when the member reconnects', async () => {
    const ada = await member('Ada', roomId, 'session-ada-000001');
    const linus = await member('Linus');
    ada.socket.disconnect();
    ada.text().insert(0, 'OFFLINE_EDIT\n'); // not sent: the socket is closed
    linus.text().insert(linus.code().length, 'WHILE_ADA_AWAY\n');
    await sleep(100);
    assert.ok(!linus.code().includes('OFFLINE_EDIT'));

    // Reconnect with a new socket (what socket.io does), rejoin, then sync again.
    const socket = await server.connect();
    const res = await emitAck(socket, 'room:join', { roomId, username: 'Ada', sessionId: 'session-ada-000001' });
    assert.equal(res.ok, true);
    const again = createYjsClient(socket);
    clients.push(again);
    // Carry Ada's offline document into the new connection, like the frontend keeps its Y.Doc.
    const { encodeStateAsUpdate, applyUpdate } = await import('yjs');
    applyUpdate(again.doc, encodeStateAsUpdate(ada.doc));
    again.start();
    await until(() => again.code().includes('WHILE_ADA_AWAY') && linus.code().includes('OFFLINE_EDIT'), 2000, 'both sides merged');
    assert.equal(again.code(), linus.code());
  });

  it('ignores malformed messages and keeps working', async () => {
    const ada = await member('Ada');
    const linus = await member('Linus');
    ada.socket.emit('yjs:sync', new Uint8Array([0xff, 0xff, 0xff, 0x01, 0x02]));
    ada.socket.emit('yjs:sync', 'not binary');
    ada.socket.emit('yjs:awareness', new Uint8Array([0x05, 0x01]));
    ada.socket.emit('yjs:awareness', { evil: true });
    await sleep(100);
    ada.text().insert(0, 'STILL_OK\n');
    await until(() => linus.code().startsWith('STILL_OK'), 2000, 'sync still works');
  });

  it('deletes the room document when the empty room is cleaned up', async () => {
    const ada = await member('Ada');
    const room = server.roomManager.rooms.get(roomId);
    const { collab } = room;
    assert.ok(collab);
    await emitAck(ada.socket, 'room:leave');
    await until(() => !server.roomManager.hasRoom(roomId), 2000, 'room removed');
    assert.equal(collab.owners.size, 0);
    assert.equal(collab.awareness.getStates().size, 0, 'awareness cleared');
  });

  it('does not change room chat or private messages', async () => {
    const ada = await member('Ada');
    const linus = await member('Linus');
    const res = await emitAck(ada.socket, 'private:send', { toId: linus.self.id, text: 'psst' });
    assert.equal(res.ok, true);
    const chat = await emitAck(ada.socket, 'chat:send', { text: 'hello room' });
    assert.equal(chat.ok, true);
  });
});
