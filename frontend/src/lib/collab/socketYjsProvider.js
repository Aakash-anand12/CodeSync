import * as syncProtocol from 'y-protocols/sync';
import * as awarenessProtocol from 'y-protocols/awareness';
import * as encoding from 'lib0/encoding';
import * as decoding from 'lib0/decoding';
import { SOCKET_EVENTS } from '../../constants/socketEvents.js';

const bytes = (data) => (data instanceof Uint8Array ? data : new Uint8Array(data));

/**
 * Connects a Y.Doc and its Awareness to the room over the app's existing Socket.IO
 * connection (no second connection). Messages use the standard y-protocols sync and
 * awareness formats, the same ones y-websocket uses; the server checks that the socket
 * is a member of the room before reading or applying any of them.
 *
 * Call start() after every successful room join (first join and every reconnect).
 * It sends a sync step 1; the server answers with what this client is missing and its own
 * step 1, so edits made while offline are sent back up and merged.
 */
export class SocketYjsProvider {
  constructor({ socket, doc, awareness, onSyncedChange }) {
    this.socket = socket;
    this.doc = doc;
    this.awareness = awareness;
    this.onSyncedChange = onSyncedChange;
    this.synced = false;
    this.resyncTimer = null;

    this.handleSync = (data) => {
      const decoder = decoding.createDecoder(bytes(data));
      const encoder = encoding.createEncoder();
      const type = syncProtocol.readSyncMessage(decoder, encoder, this.doc, this);
      if (encoding.length(encoder) > 0) this.socket.emit(SOCKET_EVENTS.YJS_SYNC, encoding.toUint8Array(encoder));
      if (type === syncProtocol.messageYjsSyncStep2) this.setSynced(true);
    };

    this.handleAwareness = (data) => {
      awarenessProtocol.applyAwarenessUpdate(this.awareness, bytes(data), this);
    };

    this.handleResync = () => {
      clearTimeout(this.resyncTimer);
      this.resyncTimer = setTimeout(() => this.start(), 500);
    };

    // Other people's cursors are stale while we are offline; the server resends them on rejoin.
    this.handleDisconnect = () => {
      this.setSynced(false);
      const others = [...this.awareness.getStates().keys()].filter((id) => id !== this.doc.clientID);
      awarenessProtocol.removeAwarenessStates(this.awareness, others, this);
    };

    // Local edits go to the server; edits that came from the server are not echoed back.
    this.handleDocUpdate = (update, origin) => {
      if (origin === this) return;
      const encoder = encoding.createEncoder();
      syncProtocol.writeUpdate(encoder, update);
      if (this.socket.connected) this.socket.emit(SOCKET_EVENTS.YJS_SYNC, encoding.toUint8Array(encoder));
      // While offline the update stays in the doc and goes up with the next start().
    };

    // Only our own cursor is sent; the server keeps everyone else's.
    this.handleAwarenessUpdate = ({ added, updated, removed }) => {
      const mine = [...added, ...updated, ...removed].filter((id) => id === this.doc.clientID);
      if (mine.length && this.socket.connected) {
        this.socket.emit(SOCKET_EVENTS.YJS_AWARENESS, awarenessProtocol.encodeAwarenessUpdate(this.awareness, mine));
      }
    };

    socket.on(SOCKET_EVENTS.YJS_SYNC, this.handleSync);
    socket.on(SOCKET_EVENTS.YJS_AWARENESS, this.handleAwareness);
    socket.on(SOCKET_EVENTS.YJS_RESYNC, this.handleResync);
    socket.on('disconnect', this.handleDisconnect);
    doc.on('update', this.handleDocUpdate);
    awareness.on('update', this.handleAwarenessUpdate);
  }

  setSynced(value) {
    if (this.synced === value) return;
    this.synced = value;
    this.onSyncedChange?.(value);
  }

  start() {
    if (!this.socket.connected) return;
    const encoder = encoding.createEncoder();
    syncProtocol.writeSyncStep1(encoder, this.doc);
    this.socket.emit(SOCKET_EVENTS.YJS_SYNC, encoding.toUint8Array(encoder));
    if (this.awareness.getLocalState() !== null) {
      this.socket.emit(SOCKET_EVENTS.YJS_AWARENESS, awarenessProtocol.encodeAwarenessUpdate(this.awareness, [this.doc.clientID]));
    }
  }

  destroy() {
    clearTimeout(this.resyncTimer);
    this.socket.off(SOCKET_EVENTS.YJS_SYNC, this.handleSync);
    this.socket.off(SOCKET_EVENTS.YJS_AWARENESS, this.handleAwareness);
    this.socket.off(SOCKET_EVENTS.YJS_RESYNC, this.handleResync);
    this.socket.off('disconnect', this.handleDisconnect);
    this.doc.off('update', this.handleDocUpdate);
    this.awareness.off('update', this.handleAwarenessUpdate);
  }
}
