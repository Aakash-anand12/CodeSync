import { randomInt } from 'node:crypto';

// Lowercase letters and digits without look-alikes (l, o, 0, 1), so codes are easy to read aloud.
const ALPHABET = 'abcdefghijkmnpqrstuvwxyz23456789';
export const ROOM_ID_LENGTH = 6;
export const ROOM_ID_PATTERN = new RegExp(`^[${ALPHABET}]{${ROOM_ID_LENGTH}}$`);

/** Random, URL-safe room id such as "x7k2p9". 32^6 ≈ 1 billion combinations. */
export function generateRoomId() {
  let id = '';
  for (let i = 0; i < ROOM_ID_LENGTH; i += 1) id += ALPHABET[randomInt(ALPHABET.length)];
  return id;
}
