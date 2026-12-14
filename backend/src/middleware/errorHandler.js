import { AppError, toClientError } from '../utils/AppError.js';

/** Last middleware: logs unexpected errors and sends a safe JSON error. Never leaks stack traces. */
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  // Malformed JSON bodies from express.json()
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: { code: 'BAD_REQUEST', message: 'Request body is not valid JSON.' } });
  }
  if (err?.type === 'entity.too.large') {
    return res.status(413).json({ error: { code: 'PAYLOAD_TOO_LARGE', message: 'Request body is too large.' } });
  }
  if (!(err instanceof AppError)) console.error('[http] unexpected error:', err);
  const status = err instanceof AppError ? err.status : 500;
  res.status(status).json({ error: toClientError(err) });
}
