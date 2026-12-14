import { Router } from 'express';
import { createRoomController } from '../controllers/room.controller.js';

export function roomRoutes(roomManager) {
  const router = Router();
  const controller = createRoomController(roomManager);

  router.post('/', controller.create); // POST /api/rooms        -> create a room
  router.get('/:roomId', controller.getOne); // GET /api/rooms/:id -> check a room exists

  return router;
}
