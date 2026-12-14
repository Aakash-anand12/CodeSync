import { validateRoomId } from '../utils/validation.js';

/** HTTP handlers for rooms. Express 5 forwards thrown errors to the error handler. */
export const createRoomController = (roomManager) => ({
  create(req, res) {
    const room = roomManager.createRoom();
    res.status(201).json(room);
  },

  getOne(req, res) {
    const roomId = validateRoomId(req.params.roomId);
    res.json(roomManager.getRoomSummary(roomId));
  },
});
