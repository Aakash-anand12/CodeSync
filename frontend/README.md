# CodeSync frontend

React + Vite app for CodeSync, a real-time collaborative code editor. Phase 1 built the landing page; Phase 2 connected it to the backend for creating and joining rooms, with room and private chat; Phase 3 added the Monaco code editor.

## Run it

```bash
cd frontend
npm install
npm run dev
```

Then open http://localhost:5173. The backend must be running too (see `../backend/README.md`). `npm run build` makes a production build in `dist/`.

The backend URL comes from `VITE_API_URL` in `.env` (default `http://localhost:5000`).

## Stack

- React 19 + Vite 8
- Tailwind CSS v4 through the `@tailwindcss/vite` plugin. There is no `tailwind.config.js`: design tokens live in `@theme` in `src/index.css`.
- React Router DOM 7 for pages
- Lucide React for icons
- Socket.IO client for live room membership and chat
- Monaco editor through `@monaco-editor/react`, bundled locally (no CDN). Setup is in `src/lib/monacoSetup.js`.

## Folder structure

```
src/
  main.jsx              App entry: React root and router
  App.jsx               Routes wrapped in the toast provider
  config.js             Env settings (backend URL)
  index.css             Tailwind import, theme tokens, base styles
  routes/               All routes in one place (AppRoutes.jsx)
  layouts/              Page shells (MainLayout: navbar + footer)
  pages/                One file per route
  components/
    layout/             Navbar, Footer
    landing/            Landing page sections
    room/               Room page parts (name form, header, members, activity)
    chat/               Room chat and private chat (tabs, messages, input)
    editor/             Code editor: Monaco wrapper, toolbar, language picker, status bar
    ui/                 Reusable building blocks (Button, Container, Logo...)
  constants/            Static content and config (copy, nav links, socket event names)
  hooks/                Reusable React hooks (useCreateRoom, useRoomConnection, useChat, useCodeEditor)
  services/             Talking to the backend: REST (api.js) and Socket.IO (socket.js)
  lib/                  Plain helper functions
  assets/               Images and other imported files
```

## Code editor (Phase 3)

- Languages: JavaScript, Python, C++ and Java, each with a starter template (`src/constants/languages.js`).
- Line numbers, syntax highlighting, auto-indent, bracket matching, folding and a dark theme (`codesync-dark`).
- Format works for JavaScript only: Monaco has no built-in formatter for Python, C++ or Java.
- Download saves the code with the right extension (Java downloads as `Main.java`).
- Clear asks first, and can either reset to the template or clear everything.
- Code is local to your browser tab for now (kept in sessionStorage per room), so other people in the room don't see it yet.
- Monaco is loaded only when a room opens, so the landing page stays fast. The build warns that the Monaco chunk is over 500 kB; that is expected.

## Not built yet

Real-time shared editing (Yjs), live cursors and running code (Judge0) come in later phases.
