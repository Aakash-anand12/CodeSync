import { uid } from './uid.js';

const NAME_KEY = 'codesync:username';
const SESSION_KEY = 'codesync:session';

export const USERNAME_MIN = 2;
export const USERNAME_MAX = 20;
const USERNAME_PATTERN = /^[\p{L}\p{N} ._-]+$/u;

/** Same rules as the backend, so most mistakes are caught before sending. Returns an error message or ''. */
export function validateUsername(value) {
  const name = value.trim().replace(/\s+/g, ' ');
  if (name.length < USERNAME_MIN) return `Name must be at least ${USERNAME_MIN} characters.`;
  if (name.length > USERNAME_MAX) return `Name must be at most ${USERNAME_MAX} characters.`;
  if (!USERNAME_PATTERN.test(name)) return 'Use letters, numbers, spaces, dots, dashes or underscores.';
  return '';
}

export const getSavedUsername = () => localStorage.getItem(NAME_KEY) ?? '';
export const saveUsername = (name) => localStorage.setItem(NAME_KEY, name);

/** One id per browser tab, so a reconnecting tab replaces its old connection instead of showing twice. */
export function getSessionId() {
  let id = sessionStorage.getItem(SESSION_KEY);
  if (!id) {
    id = uid();
    sessionStorage.setItem(SESSION_KEY, id);
  }
  return id;
}
