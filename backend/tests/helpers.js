import { io as ioClient } from 'socket.io-client';
import { createServer } from '../src/createServer.js';

/** Starts a full server on a random free port. */
export async function startTestServer(options = {}) {
  const server = createServer({ cleanupIntervalMs: 60_000, quiet: true, ...options });
  await new Promise((resolve) => server.httpServer.listen(0, resolve));
  const { port } = server.httpServer.address();
  const url = `http://localhost:${port}`;
  const clients = [];

  const connect = async () => {
    const socket = ioClient(url, { transports: ['websocket'], reconnection: false, forceNew: true });
    clients.push(socket);
    await new Promise((resolve, reject) => {
      socket.once('connect', resolve);
      socket.once('connect_error', reject);
    });
    return socket;
  };

  const stop = async () => {
    clients.forEach((s) => s.disconnect());
    await server.close();
  };

  return { ...server, url, connect, stop };
}

export const emitAck = (socket, event, payload) =>
  new Promise((resolve) => socket.emit(event, payload, resolve));

export const waitFor = (socket, event, timeoutMs = 2000) =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Timed out waiting for "${event}"`)), timeoutMs);
    socket.once(event, (data) => {
      clearTimeout(timer);
      resolve(data);
    });
  });

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Waits for the first `event` whose payload passes `predicate` (skips earlier, unrelated ones). */
export const waitForMatch = (socket, event, predicate, timeoutMs = 2000) =>
  new Promise((resolve, reject) => {
    const handler = (data) => {
      if (!predicate(data)) return;
      clearTimeout(timer);
      socket.off(event, handler);
      resolve(data);
    };
    const timer = setTimeout(() => {
      socket.off(event, handler);
      reject(new Error(`Timed out waiting for a matching "${event}"`));
    }, timeoutMs);
    socket.on(event, handler);
  });
