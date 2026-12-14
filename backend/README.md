# CodeSync backend

Express + Socket.IO server for CodeSync. Rooms live in server memory: there is no database and no sign-up.

## Run it

```bash
cd backend
npm install
npm run dev      # starts with nodemon on http://localhost:5000, restarts on file changes
npm test         # runs the automated tests
```

`npm start` runs without nodemon (use this in production). Settings are in `.env` (copy `.env.example`); every setting has a safe default.

## REST API

| Method | Path | What it does |
| --- | --- | --- |
| GET | `/api/health` | `{ "status": "ok" }` |
| POST | `/api/rooms` | Creates a room: `201 { roomId, userCount, createdAt }` |
| GET | `/api/rooms/:roomId` | Checks a room exists: `200 {...}` or `404 ROOM_NOT_FOUND` |

Errors always look like `{ "error": { "code": "ROOM_NOT_FOUND", "message": "..." } }`. Unexpected errors are logged on the server and clients only see a generic message.

## Socket.IO events

| Direction | Event | Payload |
| --- | --- | --- |
| client → server | `room:join` | `{ roomId, username, sessionId }` + ack `({ ok, room, self, members } or { ok: false, error })` |
| client → server | `room:leave` | optional ack |
| server → client | `room:members` | full members list `[{ id, username, color, joinedAt }]` |
| server → client | `room:user-joined` | `{ member }` |
| server → client | `room:user-left` | `{ member, reason: 'left' or 'disconnected' }` |
| client → server | `chat:send` | `{ text }` + ack `{ ok, message }`. Room chat, sent to everyone in the sender's room |
| server → client | `chat:message` | `{ id, from: { id, username, color }, text, at }` |
| client → server | `private:send` | `{ toId, text }` + ack `{ ok, message }`. `toId` is a member id from the members list |
| server → client | `private:message` | `{ id, from, to, text, at }`, sent only to the recipient |

The `room:join` reply also carries `roomMessages` (last 100) and `privateMessages` (only the joining member's own conversations).

## Rules

- Room ids: 6 characters from `a-z` and `2-9` without look-alikes (`l`, `o`, `0`, `1`).
- Names: 2 to 20 characters (letters, numbers, spaces, `.`, `_`, `-`), unique per room (case-insensitive).
- Up to 20 people per room and 1000 rooms per server (configurable).
- A browser tab that reconnects (same `sessionId` and same name) replaces its old connection instead of showing up twice. A duplicated tab that joins under a different name is treated as a new person.
- A join is checked fully before anything changes, so a failed join (name taken, room missing, room full) never removes you from the room you are in.
- Only the frontend URL(s) in `CLIENT_ORIGIN` can connect. This is checked on the Socket.IO connection itself, because CORS headers alone do not stop WebSocket connections from other websites.
- Messages are 1 to 500 characters. Each socket may send 8 messages per 5 seconds (room and private combined).
- Private messages: the sender is always taken from the server's record of the socket, never from the message. The recipient must be an online member of the sender's own room, addressed by public member id (socket ids are never accepted). The message is emitted only to the recipient's socket. Up to 100 messages are kept per conversation, in memory.
- The same browser tab rejoining under the same name keeps its member id, so private conversations survive refreshes and reconnects. Anyone else who later takes that name gets a new id and none of the old messages.
- Empty rooms are removed after `EMPTY_ROOM_TTL_SECONDS` (default 120). The grace period lets the creator open the new link and lets people refresh the page.

## Structure

```
src/
  server.js              Starts the server, graceful shutdown
  createServer.js        Wires Express, Socket.IO and the room manager together
  app.js                 Express app: CORS, JSON, routes, errors
  config/                env.js (environment variables), cors.js (shared CORS rules)
  routes/                REST routes
  controllers/           Request handlers
  services/roomManager.js  All room and member logic, in memory
  services/privateMessageStore.js  Private conversations per room, in memory
  socket/                Socket.IO setup, event names, room handlers, chat handlers (room + private)
  middleware/            404 and error handlers
  utils/                 Room id generator, validation, safe errors
tests/                   node:test unit, API and Socket.IO tests
```
