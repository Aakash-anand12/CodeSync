import { Router } from 'express';
import { roomRoutes } from './room.routes.js';
import { healthRoutes } from './health.routes.js';

export function apiRoutes({ roomManager }) {
  const router = Router();
  router.use('/health', healthRoutes());
  router.use('/rooms', roomRoutes(roomManager));
  return router;
}
