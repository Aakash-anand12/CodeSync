import { io } from 'socket.io-client';
import { API_URL } from '../config.js';

/** A new Socket.IO connection to the backend. Call socket.connect() when ready. */
export const createSocket = () =>
  io(API_URL, {
    autoConnect: false,
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionDelay: 500,
    reconnectionDelayMax: 5000,
  });
