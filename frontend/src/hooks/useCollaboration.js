import { useCallback, useEffect, useState } from 'react';
import * as Y from 'yjs';
import { Awareness } from 'y-protocols/awareness';
import { SocketYjsProvider } from '../lib/collab/socketYjsProvider.js';
import { DEFAULT_LANGUAGE, getLanguage } from '../constants/languages.js';

/** The shared text of one language in the room document. */
export const codeText = (doc, languageId) => doc.getText(`code:${languageId}`);

/**
 * The room's shared document (Yjs) and live cursors (Awareness), kept in sync with
 * everyone in the room over the existing socket.
 *
 * Returns { doc, awareness, synced, languageId, setLanguageId }. doc and awareness are
 * null for the first render. `languageId` is shared: when one person changes it, it
 * changes for everyone in the room.
 */
export function useCollaboration({ socket, joinCount, self }) {
  const [shared, setShared] = useState(null); // { doc, awareness }
  const [synced, setSynced] = useState(false);
  const [languageId, setLanguageState] = useState(DEFAULT_LANGUAGE);
  const [provider, setProvider] = useState(null);

  // One document per room page (the page is keyed by room id, so rooms never share one).
  useEffect(() => {
    const doc = new Y.Doc();
    const awareness = new Awareness(doc);
    setShared({ doc, awareness });
    return () => {
      awareness.destroy();
      doc.destroy();
    };
  }, []);

  const doc = shared?.doc ?? null;
  const awareness = shared?.awareness ?? null;

  // Shared language setting.
  useEffect(() => {
    if (!doc) return undefined;
    const settings = doc.getMap('settings');
    const read = () => setLanguageState(getLanguage(settings.get('language')).id);
    read();
    settings.observe(read);
    return () => settings.unobserve(read);
  }, [doc]);

  const setLanguageId = useCallback((id) => doc?.getMap('settings').set('language', getLanguage(id).id), [doc]);

  // Our name and colour on our cursor. The server replaces these with its own record anyway.
  useEffect(() => {
    if (awareness && self) awareness.setLocalStateField('user', { id: self.id, name: self.username, color: self.color });
  }, [awareness, self]);

  // Attach to the current socket. A new socket (after "Rejoin") gets a new provider.
  useEffect(() => {
    if (!socket || !doc) return undefined;
    const p = new SocketYjsProvider({ socket, doc, awareness, onSyncedChange: setSynced });
    setProvider(p);
    return () => {
      p.destroy();
      setProvider(null);
      setSynced(false);
    };
  }, [socket, doc, awareness]);

  // Sync after every successful join, including automatic reconnects.
  useEffect(() => {
    if (provider && joinCount > 0) provider.start();
  }, [provider, joinCount]);

  return { doc, awareness, synced, languageId, setLanguageId };
}
