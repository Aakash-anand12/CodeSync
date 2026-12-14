import 'dotenv/config';

const int = (value, fallback) => {
  const n = Number.parseInt(value, 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

const nodeEnv = process.env.NODE_ENV || 'development';

/** All configuration comes from environment variables (see .env.example). */
export const env = Object.freeze({
  nodeEnv,
  port: int(process.env.PORT, 5000),
  clientOrigins: (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim().replace(/\/$/, ''))
    .filter(Boolean),
  emptyRoomTtlMs: int(process.env.EMPTY_ROOM_TTL_SECONDS, 120) * 1000,
  cleanupIntervalMs: int(process.env.ROOM_CLEANUP_INTERVAL_SECONDS, 30) * 1000,
  maxUsersPerRoom: int(process.env.MAX_USERS_PER_ROOM, 20),
  maxRooms: int(process.env.MAX_ROOMS, 1000),
});
