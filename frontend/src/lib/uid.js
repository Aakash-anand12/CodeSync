/**
 * Random id that also works on plain-http pages (e.g. opening the dev server from a phone
 * via your PC's IP), where crypto.randomUUID is not available.
 */
export function uid() {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}
