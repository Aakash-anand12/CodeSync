import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { io as ioClient } from 'socket.io-client';

const serverFile = fileURLToPath(new URL('../src/server.js', import.meta.url));

describe('server.js', () => {
  it('starts, serves HTTP and Socket.IO, and shuts down cleanly', async () => {
    const port = 5600 + Math.floor(Math.random() * 300);
    const child = spawn(process.execPath, [serverFile], {
      env: { ...process.env, PORT: String(port), CLIENT_ORIGIN: 'http://localhost:5173' },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let output = '';
    child.stdout.on('data', (d) => {
      output += d;
    });
    child.stderr.on('data', (d) => {
      output += d;
    });

    try {
      await new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error(`server did not start:\n${output}`)), 8000);
        const poll = setInterval(() => {
          if (output.includes('CodeSync backend running')) {
            clearInterval(poll);
            clearTimeout(timer);
            resolve();
          }
        }, 50);
      });

      const health = await fetch(`http://localhost:${port}/api/health`);
      assert.deepEqual(await health.json(), { status: 'ok' });

      const socket = ioClient(`http://localhost:${port}`, { transports: ['websocket'], reconnection: false, forceNew: true });
      await new Promise((resolve, reject) => {
        socket.once('connect', resolve);
        socket.once('connect_error', reject);
      });
      socket.disconnect();
    } finally {
      const exited = new Promise((resolve) => child.once('exit', resolve));
      child.kill('SIGTERM');
      const code = await exited;
      assert.ok(code === 0 || code === null, `exit code ${code}`);
    }
  });
});
