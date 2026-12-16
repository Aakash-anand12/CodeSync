import * as Y from 'yjs';
import * as syncProtocol from 'y-protocols/sync';
import * as awarenessProtocol from 'y-protocols/awareness';
import * as decoding from 'lib0/decoding';
import * as encoding from 'lib0/encoding';
import { CODE_TEMPLATES, DEFAULT_LANGUAGE } from './templates.js';
import { filterAwarenessUpdate } from './awarenessFilter.js';

import { EVENTS } from '../socket/events.js';

export const COLLAB_EVENTS = Object.freeze({
  SYNC: EVENTS.YJS_SYNC, // y-protocols sync messages (step 1, step 2, update), both ways
  AWARENESS: EVENTS.YJS_AWARENESS, // y-protocols awareness updates (cursors), both ways
  RESYNC: EVENTS.YJS_RESYNC, // server -> client: some of your updates were dropped, sync again
});

const MAX_CLIENT_IDS_PER_SOCKET = 4;

/**
 * The shared Yjs document and awareness (live cursors) of one room. Lives in server
 * memory with the room and is destroyed with it.
 *
 * Document layout: one Y.Text per language ("code:javascript", ...) and a Y.Map
 * "settings" whose "language" key is the language the room is using.
 *
 * `send(target, event, payload)` delivers messages; target is { to: socketId } or
 * { room: true, except?: socketId }. It is injected so this class has no Socket.IO code.
 */
export class RoomDocument {
  constructor(roomId, send) {
    this.roomId = roomId;
    this.send = send;
    this.doc = new Y.Doc({ gc: true });
    this.awareness = new awarenessProtocol.Awareness(this.doc);
    this.awareness.setLocalState(null); // the server has no cursor of its own
    this.owners = new Map(); // socketId -> Set of Yjs client ids that socket speaks for

    // Seed on the server so two people joining at once can never both insert the templates.
    this.doc.transact(() => {
      for (const [id, template] of Object.entries(CODE_TEMPLATES)) this.doc.getText(`code:${id}`).insert(0, template);
      this.doc.getMap('settings').set('language', DEFAULT_LANGUAGE);
    }, 'seed');

    this.onDocUpdate = (update, origin) => {
      const encoder = encoding.createEncoder();
      syncProtocol.writeUpdate(encoder, update);
      // The socket that made the change already has it.
      this.send({ room: true, except: typeof origin === 'string' ? origin : undefined }, COLLAB_EVENTS.SYNC, encoding.toUint8Array(encoder));
    };
    this.doc.on('update', this.onDocUpdate);

    this.onAwarenessUpdate = ({ added, updated, removed }, origin) => {
      const changed = [...added, ...updated, ...removed];
      if (!changed.length) return;
      const update = awarenessProtocol.encodeAwarenessUpdate(this.awareness, changed);
      this.send({ room: true, except: typeof origin === 'string' ? origin : undefined }, COLLAB_EVENTS.AWARENESS, update);
    };
    this.awareness.on('update', this.onAwarenessUpdate);
  }

  /**
   * Handles a sync message from a member's socket. Returns the message type.
   * A sync step 1 (sent by a client after every join or reconnect) gets the missing
   * updates back, plus the server's own step 1 and everyone's cursors, so changes made
   * offline on either side are exchanged.
   */
  handleSync(socketId, data) {
    const decoder = decoding.createDecoder(data);
    const encoder = encoding.createEncoder();
    const type = syncProtocol.readSyncMessage(decoder, encoder, this.doc, socketId);
    if (encoding.length(encoder) > 0) this.send({ to: socketId }, COLLAB_EVENTS.SYNC, encoding.toUint8Array(encoder));

    if (type === syncProtocol.messageYjsSyncStep1) {
      const step1 = encoding.createEncoder();
      syncProtocol.writeSyncStep1(step1, this.doc);
      this.send({ to: socketId }, COLLAB_EVENTS.SYNC, encoding.toUint8Array(step1));
      const states = [...this.awareness.getStates().keys()];
      if (states.length) {
        this.send({ to: socketId }, COLLAB_EVENTS.AWARENESS, awarenessProtocol.encodeAwarenessUpdate(this.awareness, states));
      }
    }
    return type;
  }

  /** Applies a member's cursor update after checking who it speaks for (see awarenessFilter). */
  handleAwareness(socketId, member, data) {
    const own = this.owners.get(socketId) ?? new Set();
    const canUse = (clientID) => {
      if (clientID === this.doc.clientID) return false;
      for (const [sid, ids] of this.owners) if (sid !== socketId && ids.has(clientID)) return false;
      return own.has(clientID) || own.size < MAX_CLIENT_IDS_PER_SOCKET;
    };
    const filtered = filterAwarenessUpdate(data, member, canUse);
    if (!filtered) return;
    filtered.clientIds.forEach((id) => own.add(id));
    this.owners.set(socketId, own);
    awarenessProtocol.applyAwarenessUpdate(this.awareness, filtered.update, socketId);
  }

  /** Removes the cursors of a socket that left or disconnected, and tells the room. */
  removeSocket(socketId) {
    const ids = this.owners.get(socketId);
    this.owners.delete(socketId);
    if (ids?.size) awarenessProtocol.removeAwarenessStates(this.awareness, [...ids], 'left');
  }

  /** Text of one language, for tests and debugging. */
  getCode(languageId) {
    return this.doc.getText(`code:${languageId}`).toString();
  }

  destroy() {
    this.doc.off('update', this.onDocUpdate);
    this.awareness.off('update', this.onAwarenessUpdate);
    this.awareness.destroy(); // stops its timer
    this.doc.destroy();
    this.owners.clear();
  }
}
