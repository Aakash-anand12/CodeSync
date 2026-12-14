import http from 'node:http';
import { createApp } from './app.js';
import { createSocketServer } from './socket/index.js';
import { RoomManager } from './services/roomManager.js';
import { env } from './config/env.js';

/** Builds the full server (Express + Socket.IO + rooms) without starting it. Used by server.js and tests. */
export function createServer(options = {}) {
  const settings = {
    maxUsersPerRoom: env.maxUsersPerRoom,
    maxRooms: env.maxRooms,
    emptyRoomTtlMs: env.emptyRoomTtlMs,
    cleanupIntervalMs: env.cleanupIntervalMs,
    ...options,
  };

  const roomManager = new RoomManager(settings);
  const app = createApp({ roomManager });
  const httpServer = http.createServer(app);
  const io = createSocketServer(httpServer, { roomManager });

  roomManager.startCleanup(settings.cleanupIntervalMs, (deleted) => {
    if (!settings.quiet) console.log(`[rooms] removed empty room(s): ${deleted.join(', ')}`);
  });

  const close = () =>
    new Promise((resolve) => {
      roomManager.stopCleanup();
      io.close(() => resolve());
    });

  return { app, httpServer, io, roomManager, close };
}
