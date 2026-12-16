import { useCallback, useEffect, useRef, useState } from 'react';
import { createSocket } from '../services/socket.js';
import { SOCKET_EVENTS } from '../constants/socketEvents.js';
import { getSessionId } from '../lib/session.js';

const NETWORK_ERROR = { code: 'NETWORK', message: "Can't reach the CodeSync server. Check that the backend is running." };

/**
 * Socket connection for one room.
 * status: 'idle' | 'connecting' | 'connected' | 'reconnecting' | 'error'
 * join(username) resolves to { ok: true } or { ok: false, error: { code, message } }.
 */
export function useRoomConnection(roomId, { onActivity } = {}) {
  const socketRef = useRef(null);
  const activityRef = useRef(onActivity);
  activityRef.current = onActivity;

  const [status, setStatus] = useState('idle');
  const [self, setSelf] = useState(null);
  const [members, setMembers] = useState([]);
  const [error, setError] = useState(null);
  const [socket, setSocket] = useState(null); // for features such as chat that need the live connection
  const [history, setHistory] = useState(null); // { roomMessages, privateMessages } from the latest (re)join
  const [joinCount, setJoinCount] = useState(0); // goes up after every successful (re)join, so features can resync

  const teardown = useCallback(() => {
    const socket = socketRef.current;
    if (!socket) return;
    socket.removeAllListeners();
    socket.disconnect();
    socketRef.current = null;
    setSocket(null);
  }, []);

  const join = useCallback(
    (username) =>
      new Promise((resolve) => {
        teardown();
        const socket = createSocket();
        socketRef.current = socket;
        setSocket(socket);
        let joinedOnce = false;
        setStatus('connecting');
        setError(null);

        const fail = (err) => {
          teardown();
          setStatus('idle');
          resolve({ ok: false, error: err });
        };

        // Runs on the first connect and again after every automatic reconnect.
        socket.on('connect', () => {
          socket.emit(SOCKET_EVENTS.JOIN, { roomId, username, sessionId: getSessionId() }, (res) => {
            if (!res?.ok) {
              if (!joinedOnce) return fail(res?.error ?? NETWORK_ERROR);
              // Rejoin after a reconnect failed, e.g. the room expired while we were offline.
              setStatus('error');
              setError(res?.error ?? NETWORK_ERROR);
              teardown();
              return undefined;
            }
            if (joinedOnce) activityRef.current?.({ type: 'reconnected' });
            joinedOnce = true;
            setSelf(res.self);
            setMembers(res.members);
            setHistory({ roomMessages: res.roomMessages ?? [], privateMessages: res.privateMessages ?? [] });
            setStatus('connected');
            setJoinCount((n) => n + 1);
            resolve({ ok: true });
            return undefined;
          });
        });

        socket.on('connect_error', () => {
          if (!joinedOnce) fail(NETWORK_ERROR);
          else setStatus('reconnecting');
        });

        socket.on('disconnect', (reason) => {
          if (reason === 'io client disconnect') return;
          if (reason === 'io server disconnect') {
            // The server only does this when the same tab joined again under the same name,
            // for example from a duplicated browser tab.
            setStatus('error');
            setError({
              code: 'REPLACED',
              message: 'This room was opened again with your name in another tab, so this tab was disconnected.',
            });
            return;
          }
          setStatus('reconnecting');
        });

        socket.on(SOCKET_EVENTS.MEMBERS, setMembers);
        socket.on(SOCKET_EVENTS.USER_JOINED, ({ member }) => activityRef.current?.({ type: 'joined', member }));
        socket.on(SOCKET_EVENTS.USER_LEFT, ({ member, reason }) => activityRef.current?.({ type: 'left', member, reason }));

        socket.connect();
      }),
    [roomId, teardown],
  );

  const leave = useCallback(() => {
    socketRef.current?.emit(SOCKET_EVENTS.LEAVE);
    teardown();
    setStatus('idle');
    setSelf(null);
    setMembers([]);
    setHistory(null);
  }, [teardown]);

  // Disconnect when leaving the page or switching rooms.
  useEffect(() => teardown, [roomId, teardown]);

  return { status, self, members, error, join, leave, socket, history, joinCount };
}
