// Must match the backend's room ids: 6 characters, no look-alikes such as l, o, 0, 1.
export const ROOM_CODE_PATTERN = /^[abcdefghijkmnpqrstuvwxyz23456789]{6}$/;

export const isValidRoomCode = (code) => ROOM_CODE_PATTERN.test(code);

/** Accepts a bare code ("x7k2p9") or a pasted link (".../room/x7k2p9") and returns the code, or null. */
export function parseRoomCode(input) {
  const value = input.trim().toLowerCase().replace(/\/+$/, '');
  const code = value.includes('/room/') ? value.split('/room/').pop().split(/[?#/]/)[0] : value;
  return isValidRoomCode(code) ? code : null;
}

/** Full shareable link for a room. */
export const roomUrl = (roomId) => `${window.location.origin}/room/${roomId}`;
