import { AppError, ErrorCodes } from '../utils/AppError.js';

export function notFound(_req, _res, next) {
  next(new AppError(ErrorCodes.NOT_FOUND, 'Route not found.', 404));
}
