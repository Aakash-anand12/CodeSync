/** Must match backend/src/socket/events.js */
export const SOCKET_EVENTS = Object.freeze({
  JOIN: 'room:join',
  LEAVE: 'room:leave',
  CHAT_SEND: 'chat:send',
  PRIVATE_SEND: 'private:send',
  MEMBERS: 'room:members',
  USER_JOINED: 'room:user-joined',
  USER_LEFT: 'room:user-left',
  CHAT_MESSAGE: 'chat:message',
  PRIVATE_MESSAGE: 'private:message',
  YJS_SYNC: 'yjs:sync',
  YJS_AWARENESS: 'yjs:awareness',
  YJS_RESYNC: 'yjs:resync',
});
