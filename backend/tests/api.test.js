import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer } from './helpers.js';

describe('REST API', () => {
  let server;
  before(async () => {
    server = await startTestServer();
  });
  after(() => server.stop());

  it('GET /api/health answers without internal details', async () => {
    const res = await fetch(`${server.url}/api/health`);
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { status: 'ok' });
    assert.equal(res.headers.get('x-powered-by'), null);
  });

  it('POST /api/rooms creates several unique rooms', async () => {
    const ids = [];
    for (let i = 0; i < 5; i += 1) {
      const res = await fetch(`${server.url}/api/rooms`, { method: 'POST' });
      assert.equal(res.status, 201);
      const body = await res.json();
      assert.match(body.roomId, /^[a-z2-9]{6}$/);
      assert.equal(body.userCount, 0);
      ids.push(body.roomId);
    }
    assert.equal(new Set(ids).size, 5);
  });

  it('GET /api/rooms/:id finds existing rooms and 404s missing ones', async () => {
    const { roomId } = await (await fetch(`${server.url}/api/rooms`, { method: 'POST' })).json();
    const found = await fetch(`${server.url}/api/rooms/${roomId.toUpperCase()}`);
    assert.equal(found.status, 200);
    assert.equal((await found.json()).roomId, roomId);

    const missing = await fetch(`${server.url}/api/rooms/zzzzzz`);
    assert.equal(missing.status, 404);
    assert.equal((await missing.json()).error.code, 'ROOM_NOT_FOUND');

    const invalid = await fetch(`${server.url}/api/rooms/bad!`);
    assert.equal(invalid.status, 400);
    assert.equal((await invalid.json()).error.code, 'INVALID_ROOM_ID');
  });

  it('returns safe JSON errors for unknown routes and bad JSON', async () => {
    const res = await fetch(`${server.url}/api/nope`);
    assert.equal(res.status, 404);
    assert.equal((await res.json()).error.code, 'NOT_FOUND');

    const bad = await fetch(`${server.url}/api/rooms`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{broken',
    });
    assert.equal(bad.status, 400);
    const text = JSON.stringify(await bad.json());
    assert.doesNotMatch(text, /\.js:\d+|\bat \w+ \(/, 'no stack trace leaked');
  });

  it('sends CORS headers only to the allowed frontend origin', async () => {
    const ok = await fetch(`${server.url}/api/health`, { headers: { Origin: 'http://localhost:5173' } });
    assert.equal(ok.headers.get('access-control-allow-origin'), 'http://localhost:5173');
    const evil = await fetch(`${server.url}/api/health`, { headers: { Origin: 'https://evil.example' } });
    assert.equal(evil.headers.get('access-control-allow-origin'), null);
  });
});
