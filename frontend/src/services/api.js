import { API_URL } from '../config.js';

/** Error with the backend's safe error code, e.g. ROOM_NOT_FOUND. */
export class ApiError extends Error {
  constructor(code, message, status) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

async function request(path, options = {}) {
  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    });
  } catch {
    throw new ApiError('NETWORK', "Can't reach the CodeSync server. Check that the backend is running.", 0);
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(body?.error?.code ?? 'UNKNOWN', body?.error?.message ?? 'Something went wrong.', res.status);
  }
  return body;
}

export const roomApi = {
  /** POST /api/rooms -> { roomId, userCount, createdAt } */
  create: () => request('/api/rooms', { method: 'POST' }),
  /** GET /api/rooms/:id -> { roomId, userCount, createdAt } or ApiError ROOM_NOT_FOUND */
  get: (roomId) => request(`/api/rooms/${encodeURIComponent(roomId)}`),
};
