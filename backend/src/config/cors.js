import { env } from './env.js';

/**
 * Requests without an Origin header (curl, health checks, server-to-server) are allowed:
 * browsers always send Origin on cross-site requests, so websites are still limited
 * to the frontend URL(s) in CLIENT_ORIGIN.
 */
export const isAllowedOrigin = (origin) => !origin || env.clientOrigins.includes(origin);

/** Shared by Express and Socket.IO so both accept exactly the same frontend origins. */
export const corsOptions = {
  origin(origin, callback) {
    callback(null, isAllowedOrigin(origin));
  },
  methods: ['GET', 'POST'],
};
