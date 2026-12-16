import * as decoding from 'lib0/decoding';
import * as encoding from 'lib0/encoding';

const MAX_STATE_JSON = 4_000; // a cursor state is a few hundred bytes
const MAX_ENTRIES = 16;

/**
 * Reads a y-protocols awareness update (the format written by encodeAwarenessUpdate:
 * count, then clientID, clock and JSON state for each entry), keeps only what this
 * member may say, and writes it back in the same format.
 *
 * - `user` (name, colour, id) is always replaced with the server's record of the member,
 *   so nobody can show a cursor under someone else's name or colour.
 * - Only the `selection` field is kept from the client, everything else is dropped.
 * - `canUse(clientID)` decides whether this socket may speak for that Yjs client id.
 *
 * Returns { update, clientIds } or null if nothing usable was left. Throws on malformed input.
 */
export function filterAwarenessUpdate(data, member, canUse) {
  const decoder = decoding.createDecoder(data);
  const count = decoding.readVarUint(decoder);
  if (count > MAX_ENTRIES) throw new Error('too many awareness entries');

  const entries = [];
  for (let i = 0; i < count; i++) {
    const clientID = decoding.readVarUint(decoder);
    const clock = decoding.readVarUint(decoder);
    const json = decoding.readVarString(decoder);
    if (json.length > MAX_STATE_JSON || !canUse(clientID)) continue;

    const parsed = JSON.parse(json);
    let state = null;
    if (parsed !== null) {
      if (typeof parsed !== 'object' || Array.isArray(parsed)) continue;
      state = { user: { id: member.id, name: member.username, color: member.color } };
      if (parsed.selection && typeof parsed.selection === 'object') state.selection = parsed.selection;
    }
    entries.push({ clientID, clock, state });
  }
  if (!entries.length) return null;

  const encoder = encoding.createEncoder();
  encoding.writeVarUint(encoder, entries.length);
  for (const { clientID, clock, state } of entries) {
    encoding.writeVarUint(encoder, clientID);
    encoding.writeVarUint(encoder, clock);
    encoding.writeVarString(encoder, JSON.stringify(state));
  }
  return { update: encoding.toUint8Array(encoder), clientIds: entries.map((e) => e.clientID) };
}
