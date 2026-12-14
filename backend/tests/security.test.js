import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { io as ioClient } from 'socket.io-client';
import { emitAck, sleep, startTestServer } from './helpers.js';

const tryConnect = (url, options) =>
  new Promise((resolve) => {
    const socket = ioClient(url, { reconnection: false, forceNew: true, ...options });
    const done = (ok) => {
      socket.disconnect();
      resolve(ok);
    };
    socket.once('connect', () => done(true));
    socket.once('connect_error', () => done(false));
    setTimeout(() => done(false), 3000);
  });

describe('Socket.IO origin and payload checks', () => {
  let server;
  before(async () => {
    server = await startTestServer();
  });
  after(() => server.stop());

  it('accepts the allowed frontend origin', async () => {
    const headers = { Origin: 'http://localhost:5173' };
    assert.equal(await tryConnect(server.url, { transports: ['websocket'], extraHeaders: headers }), true);
    assert.equal(await tryConnect(server.url, { transports: ['polling'], extraHeaders: headers }), true);
  });

  it('rejects other websites over WebSocket and polling', async () => {
    const headers = { Origin: 'https://evil.example' };
    assert.equal(await tryConnect(server.url, { transports: ['websocket'], extraHeaders: headers }), false);
    assert.equal(await tryConnect(server.url, { transports: ['polling'], extraHeaders: headers }), false);
  });

  it('survives malformed payloads and keeps working', async () => {
    const socket = await server.connect();
    const bad = ['string', 42, [], [1, 2], { roomId: { $gt: '' }, username: ['x'] }, { roomId: 'abcdef', username: 'a'.repeat(5000) }, null, true];
    for (const payload of bad) {
      const res = await emitAck(socket, 'room:join', payload);
      assert.equal(res.ok, false);
      assert.ok(res.error.code && res.error.message);
      assert.doesNotMatch(JSON.stringify(res), /\.js:\d+|\bat \w+ \(/, 'no stack traces');
    }
    socket.emit('room:leave', 'garbage');
    socket.emit('unknown:event', { a: 1 });
    await sleep(50);
    assert.equal(socket.connected, true);
    const health = await fetch(`${server.url}/api/health`);
    assert.equal(health.status, 200);
  });

  it('drops a connection that sends an oversized message, without crashing', async () => {
    const socket = await server.connect();
    const closed = new Promise((resolve) => socket.once('disconnect', resolve));
    socket.emit('room:join', { roomId: 'abcdef', username: 'x'.repeat(200_000) });
    await closed;
    const health = await fetch(`${server.url}/api/health`);
    assert.equal(health.status, 200);
  });
});
