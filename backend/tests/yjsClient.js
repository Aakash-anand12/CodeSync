import * as Y from 'yjs';
import * as syncProtocol from 'y-protocols/sync';
import * as awarenessProtocol from 'y-protocols/awareness';
import * as encoding from 'lib0/encoding';
import * as decoding from 'lib0/decoding';

const bytes = (data) => (data instanceof Uint8Array ? data : new Uint8Array(data));

/**
 * A minimal Yjs client for tests. It speaks the same messages as the frontend's
 * SocketYjsProvider (frontend/src/lib/collab/socketYjsProvider.js).
 */
export function createYjsClient(socket) {
  const doc = new Y.Doc();
  const awareness = new awarenessProtocol.Awareness(doc);
  const origin = Symbol('server');
  const client = { doc, awareness, socket, syncedCount: 0, received: { sync: 0, awareness: 0 } };

  socket.on('yjs:sync', (data) => {
    client.received.sync++;
    const encoder = encoding.createEncoder();
    const type = syncProtocol.readSyncMessage(decoding.createDecoder(bytes(data)), encoder, doc, origin);
    if (encoding.length(encoder) > 0) socket.emit('yjs:sync', encoding.toUint8Array(encoder));
    if (type === syncProtocol.messageYjsSyncStep2) client.syncedCount++;
  });
  socket.on('yjs:awareness', (data) => {
    client.received.awareness++;
    awarenessProtocol.applyAwarenessUpdate(awareness, bytes(data), origin);
  });
  doc.on('update', (update, o) => {
    if (o === origin || !socket.connected) return;
    const encoder = encoding.createEncoder();
    syncProtocol.writeUpdate(encoder, update);
    socket.emit('yjs:sync', encoding.toUint8Array(encoder));
  });
  awareness.on('update', ({ added, updated, removed }) => {
    const mine = [...added, ...updated, ...removed].filter((id) => id === doc.clientID);
    if (mine.length && socket.connected) socket.emit('yjs:awareness', awarenessProtocol.encodeAwarenessUpdate(awareness, mine));
  });

  client.start = () => {
    const encoder = encoding.createEncoder();
    syncProtocol.writeSyncStep1(encoder, doc);
    socket.emit('yjs:sync', encoding.toUint8Array(encoder));
  };
  client.text = (lang = 'javascript') => doc.getText(`code:${lang}`);
  client.code = (lang = 'javascript') => client.text(lang).toString();
  client.destroy = () => {
    awareness.destroy();
    doc.destroy();
  };
  return client;
}

/** Polls until fn() is truthy. */
export async function until(fn, timeoutMs = 2000, label = 'condition') {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (await fn()) return;
    await new Promise((r) => setTimeout(r, 10));
  }
  throw new Error(`Timed out waiting for ${label}`);
}
