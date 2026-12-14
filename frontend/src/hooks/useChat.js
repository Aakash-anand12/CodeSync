import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SOCKET_EVENTS } from '../constants/socketEvents.js';

const byTime = (a, b) => a.at - b.at;

/** Adds messages that are not there yet (by id), keeping time order. */
function mergeMessages(list, incoming) {
  const seen = new Set(list.map((m) => m.id));
  const fresh = incoming.filter((m) => !seen.has(m.id));
  return fresh.length ? [...list, ...fresh].sort(byTime) : list;
}

const peerOf = (message, selfId) => (message.from.id === selfId ? message.to : message.from);

/**
 * Room chat and private (1-to-1) chat state for one room.
 * The server decides who a message is from and who receives it; this hook only
 * keeps what this user was given and tracks what they have not read yet.
 */
export function useChat({ socket, self, members, history, onPrivateNotice }) {
  const selfId = self?.id;
  const [tab, setTab] = useState('room'); // 'room' | 'private'
  const [activePeerId, setActivePeerId] = useState(null);
  const [roomMessages, setRoomMessages] = useState([]);
  const [privateMessages, setPrivateMessages] = useState([]);
  const [unreadRoom, setUnreadRoom] = useState(0);
  const [unreadByPeer, setUnreadByPeer] = useState({});

  // Refs so socket listeners always see the current view without re-subscribing.
  const viewRef = useRef({ tab, activePeerId });
  viewRef.current = { tab, activePeerId };
  const noticeRef = useRef(onPrivateNotice);
  noticeRef.current = onPrivateNotice;

  // History arrives with every (re)join; merge it so reconnects never duplicate or lose messages.
  useEffect(() => {
    if (!history) return;
    setRoomMessages((list) => mergeMessages(list, history.roomMessages));
    setPrivateMessages((list) => mergeMessages(list, history.privateMessages));
  }, [history]);

  useEffect(() => {
    if (!socket || !selfId) return undefined;

    const onRoomMessage = (message) => {
      setRoomMessages((list) => mergeMessages(list, [message]));
      if (viewRef.current.tab !== 'room') setUnreadRoom((n) => n + 1);
    };

    const onPrivateMessage = (message) => {
      const peer = peerOf(message, selfId);
      setPrivateMessages((list) => mergeMessages(list, [message]));
      const { tab: currentTab, activePeerId: currentPeer } = viewRef.current;
      if (!(currentTab === 'private' && currentPeer === peer.id)) {
        setUnreadByPeer((u) => ({ ...u, [peer.id]: (u[peer.id] ?? 0) + 1 }));
        noticeRef.current?.(peer);
      }
    };

    socket.on(SOCKET_EVENTS.CHAT_MESSAGE, onRoomMessage);
    socket.on(SOCKET_EVENTS.PRIVATE_MESSAGE, onPrivateMessage);
    return () => {
      socket.off(SOCKET_EVENTS.CHAT_MESSAGE, onRoomMessage);
      socket.off(SOCKET_EVENTS.PRIVATE_MESSAGE, onPrivateMessage);
    };
  }, [socket, selfId]);

  const emitWithAck = useCallback(
    (event, payload) =>
      new Promise((resolve) => {
        if (!socket?.connected) {
          resolve({ ok: false, error: { code: 'OFFLINE', message: 'You are offline. Wait for the connection to come back.' } });
          return;
        }
        socket.timeout(8000).emit(event, payload, (err, res) => {
          resolve(err ? { ok: false, error: { code: 'TIMEOUT', message: 'The server did not answer. Try again.' } } : res);
        });
      }),
    [socket],
  );

  const sendRoomMessage = useCallback(
    async (text) => {
      const res = await emitWithAck(SOCKET_EVENTS.CHAT_SEND, { text });
      if (res?.ok) setRoomMessages((list) => mergeMessages(list, [res.message]));
      return res;
    },
    [emitWithAck],
  );

  const sendPrivateMessage = useCallback(
    async (text) => {
      if (!activePeerId) return { ok: false, error: { code: 'INVALID_RECIPIENT', message: 'Pick someone to message.' } };
      const res = await emitWithAck(SOCKET_EVENTS.PRIVATE_SEND, { toId: activePeerId, text });
      if (res?.ok) setPrivateMessages((list) => mergeMessages(list, [res.message]));
      return res;
    },
    [activePeerId, emitWithAck],
  );

  const showRoom = useCallback(() => {
    setTab('room');
    setUnreadRoom(0);
  }, []);

  const showPrivate = useCallback(() => setTab('private'), []);

  const openPrivate = useCallback((peerId) => {
    setTab('private');
    setActivePeerId(peerId);
    setUnreadByPeer((u) => {
      if (!u[peerId]) return u;
      const next = { ...u };
      delete next[peerId];
      return next;
    });
  }, []);

  const closePrivate = useCallback(() => setActivePeerId(null), []);

  // Everyone this user can talk to: online members plus anyone they already have a conversation with.
  const peers = useMemo(() => {
    const map = new Map();
    for (const m of members) if (m.id !== selfId) map.set(m.id, { id: m.id, username: m.username, color: m.color, online: true });
    for (const msg of privateMessages) {
      const p = peerOf(msg, selfId);
      if (!map.has(p.id)) map.set(p.id, { ...p, online: false });
    }
    return [...map.values()].map((p) => {
      const thread = privateMessages.filter((m) => m.from.id === p.id || m.to.id === p.id);
      return { ...p, last: thread.at(-1) ?? null, unread: unreadByPeer[p.id] ?? 0 };
    });
  }, [members, privateMessages, selfId, unreadByPeer]);

  const activePeer = peers.find((p) => p.id === activePeerId) ?? null;
  const activeThread = useMemo(
    () => (activePeerId ? privateMessages.filter((m) => m.from.id === activePeerId || m.to.id === activePeerId) : []),
    [activePeerId, privateMessages],
  );
  const unreadPrivate = Object.values(unreadByPeer).reduce((a, b) => a + b, 0);

  return {
    tab,
    showRoom,
    showPrivate,
    roomMessages,
    unreadRoom,
    sendRoomMessage,
    peers,
    activePeer,
    activeThread,
    unreadPrivate,
    unreadByPeer,
    openPrivate,
    closePrivate,
    sendPrivateMessage,
  };
}
