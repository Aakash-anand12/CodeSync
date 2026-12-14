import {
  Download,
  GitMerge,
  Link2,
  MessageSquare,
  MousePointer2,
  Play,
  RefreshCw,
  ShieldCheck,
  Users,
  Zap,
} from 'lucide-react';

export const FEATURES = [
  { icon: Zap, title: 'Instant sync', text: 'Every keystroke reaches everyone in the room in milliseconds.' },
  { icon: MousePointer2, title: 'Live cursors', text: 'See where each person is typing, with their name and colour.' },
  { icon: GitMerge, title: 'Conflict-free editing', text: 'Powered by CRDTs, so two people on the same line never clash.' },
  { icon: Play, title: 'Run code together', text: 'Run JavaScript, Python, C++ or Java and share the output.' },
  { icon: MessageSquare, title: 'Room chat', text: 'Talk it through in a side panel, with typing indicators.' },
  { icon: RefreshCw, title: 'Auto-reconnect', text: 'Lose Wi-Fi for a moment and pick up right where you left off.' },
  { icon: Users, title: "Who's online", text: 'A live members list shows exactly who is in the room.' },
  { icon: Download, title: 'Copy and download', text: 'Share the room link in one click and save your code as a file.' },
  { icon: ShieldCheck, title: 'Private by default', text: 'No accounts and no database. Idle rooms delete themselves.' },
];

export const STEPS = [
  { icon: Zap, title: 'Create a room', text: 'One click gives you a unique link like codesync.app/room/x7k2p9.' },
  { icon: Link2, title: 'Share the link', text: 'Friends open it, type their name, pick a colour and they are in.' },
  { icon: Play, title: 'Code and run', text: 'Write together, chat on the side and run the code for everyone.' },
];

export const LANGUAGES = [
  { name: 'JavaScript', short: 'JS', color: '#facc15' },
  { name: 'Python', short: 'PY', color: '#60a5fa' },
  { name: 'C++', short: 'C++', color: '#f472b6' },
  { name: 'Java', short: 'JV', color: '#fb923c' },
];

export const TECH_STACK = [
  { group: 'Frontend', items: ['React', 'Vite', 'Tailwind CSS', 'Monaco Editor'] },
  { group: 'Realtime', items: ['Node.js', 'Express', 'Socket.IO', 'Yjs CRDT'] },
  { group: 'Execution', items: ['Judge0 API', 'Rate limiting'] },
  { group: 'Deploy', items: ['Vercel', 'Render'] },
];
