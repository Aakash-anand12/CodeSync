import { AppError, ErrorCodes } from './AppError.js';
import { ROOM_ID_PATTERN } from './roomId.js';

export const USERNAME_MIN = 2;
export const USERNAME_MAX = 20;
// Letters (any language), digits, spaces, and . _ -
const USERNAME_PATTERN = /^[\p{L}\p{N} ._-]+$/u;

/** Returns a normalised room id or throws INVALID_ROOM_ID. */
export function validateRoomId(value) {
  const roomId = typeof value === 'string' ? value.trim().toLowerCase() : '';
  if (!ROOM_ID_PATTERN.test(roomId)) {
    throw new AppError(ErrorCodes.INVALID_ROOM_ID, 'That room code is not valid.');
  }
  return roomId;
}

/** Returns a trimmed username or throws INVALID_USERNAME. */
export function validateUsername(value) {
  const username = typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';
  if (username.length < USERNAME_MIN || username.length > USERNAME_MAX) {
    throw new AppError(ErrorCodes.INVALID_USERNAME, `Name must be ${USERNAME_MIN} to ${USERNAME_MAX} characters.`);
  }
  if (!USERNAME_PATTERN.test(username)) {
    throw new AppError(ErrorCodes.INVALID_USERNAME, 'Name can only use letters, numbers, spaces, dots, dashes and underscores.');
  }
  return username;
}

/** Optional per-tab id the client sends so a reconnecting tab replaces its old connection. */
export function sanitizeSessionId(value) {
  return typeof value === 'string' && /^[A-Za-z0-9-]{8,64}$/.test(value) ? value : null;
}

export const MESSAGE_MAX = 500;
const MEMBER_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** Public member ids are server-made UUIDs. Anything else (a socket id, a name, an object) is rejected. */
export function validateMemberId(value) {
  if (typeof value !== 'string' || !MEMBER_ID_PATTERN.test(value)) {
    throw new AppError(ErrorCodes.INVALID_RECIPIENT, 'Choose someone in this room to message.');
  }
  return value;
}

/** Returns trimmed message text or throws INVALID_MESSAGE. */
export function validateMessageText(value) {
  const text = typeof value === 'string' ? value.trim() : '';
  if (!text) throw new AppError(ErrorCodes.INVALID_MESSAGE, 'Message cannot be empty.');
  if (text.length > MESSAGE_MAX) throw new AppError(ErrorCodes.INVALID_MESSAGE, `Messages can be at most ${MESSAGE_MAX} characters.`);
  return text;
}
