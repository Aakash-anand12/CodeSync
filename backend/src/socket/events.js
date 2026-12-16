/** Socket.IO event names, shared in one place so client and server stay in step. */
export const EVENTS = Object.freeze({
  // client -> server
  JOIN: 'room:join',
  LEAVE: 'room:leave',
  CHAT_SEND: 'chat:send',
  PRIVATE_SEND: 'private:send',
  // server -> client
  MEMBERS: 'room:members',
  USER_JOINED: 'room:user-joined',
  USER_LEFT: 'room:user-left',
  CHAT_MESSAGE: 'chat:message',
  PRIVATE_MESSAGE: 'private:message',
  // both ways: real-time editing (binary y-protocols messages)
  YJS_SYNC: 'yjs:sync',
  YJS_AWARENESS: 'yjs:awareness',
  // server -> client
  YJS_RESYNC: 'yjs:resync',
});
