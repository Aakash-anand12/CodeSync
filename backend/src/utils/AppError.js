/**
 * An error that is safe to show to clients. Anything that is not an AppError
 * is treated as an internal error and its details are never sent to clients.
 */
export class AppError extends Error {
  constructor(code, message, status = 400) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.status = status;
  }

  toJSON() {
    return { code: this.code, message: this.message };
  }
}

export const ErrorCodes = Object.freeze({
  INVALID_ROOM_ID: 'INVALID_ROOM_ID',
  INVALID_USERNAME: 'INVALID_USERNAME',
  ROOM_NOT_FOUND: 'ROOM_NOT_FOUND',
  ROOM_FULL: 'ROOM_FULL',
  USERNAME_TAKEN: 'USERNAME_TAKEN',
  SERVER_FULL: 'SERVER_FULL',
  NOT_IN_ROOM: 'NOT_IN_ROOM',
  INVALID_RECIPIENT: 'INVALID_RECIPIENT',
  RECIPIENT_NOT_FOUND: 'RECIPIENT_NOT_FOUND',
  RECIPIENT_OFFLINE: 'RECIPIENT_OFFLINE',
  INVALID_MESSAGE: 'INVALID_MESSAGE',
  RATE_LIMITED: 'RATE_LIMITED',
  NOT_FOUND: 'NOT_FOUND',
  INTERNAL: 'INTERNAL_ERROR',
});

/** Converts any error into a safe { code, message } for clients. */
export const toClientError = (err) =>
  err instanceof AppError ? err.toJSON() : { code: ErrorCodes.INTERNAL, message: 'Something went wrong. Please try again.' };
