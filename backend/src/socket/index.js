import { Server } from 'socket.io';
import { corsOptions, isAllowedOrigin } from '../config/cors.js';
import { registerRoomHandlers } from './roomHandlers.js';
import { registerChatHandlers } from './chatHandlers.js';
import { registerCollabHandlers } from './collabHandlers.js';

/** Attaches Socket.IO to the HTTP server and wires up all socket handlers. */
export function createSocketServer(httpServer, { roomManager }) {
  const io = new Server(httpServer, {
    cors: corsOptions,
    maxHttpBufferSize: 1e5, // 100 KB per message is plenty for room events
    pingInterval: 20_000,
    pingTimeout: 20_000,
    // CORS headers alone do not stop WebSocket connections from other websites,
    // so the Origin header is checked here for every transport.
    allowRequest: (req, callback) => callback(null, isAllowedOrigin(req.headers.origin)),
  });

  io.on('connection', (socket) => {
    registerRoomHandlers(io, socket, roomManager);
    registerChatHandlers(io, socket, roomManager);
    registerCollabHandlers(io, socket, roomManager);
  });

  return io;
}
