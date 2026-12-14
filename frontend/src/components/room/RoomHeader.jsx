import { useState } from 'react';
import { Check, Copy, LogOut } from 'lucide-react';
import Button from '../ui/Button.jsx';
import ConnectionStatus from './ConnectionStatus.jsx';
import { roomUrl } from '../../lib/roomCode.js';
import { useToast } from '../ui/Toast.jsx';

export default function RoomHeader({ roomId, status, onLeave }) {
  const toast = useToast();
  const [copied, setCopied] = useState(false);
  const link = roomUrl(roomId);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      toast('Room link copied', 'success');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast("Couldn't copy. Select the link and copy it manually.", 'error');
    }
  };

  return (
    <div className="flex flex-col gap-5 rounded-2xl border border-line bg-surface p-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <div className="flex items-center gap-3">
          <p className="text-xs font-semibold tracking-widest text-slate-500 uppercase">Room</p>
          <ConnectionStatus status={status} />
        </div>
        <h1 className="mt-1.5 font-mono text-2xl font-semibold tracking-wider text-white" data-testid="room-id">
          {roomId}
        </h1>
        <p className="mt-1 truncate font-mono text-xs text-slate-500">{link}</p>
      </div>
      <div className="flex shrink-0 gap-2">
        <Button variant="secondary" size="sm" onClick={copy}>
          {copied ? <Check className="size-4 text-emerald-300" /> : <Copy className="size-4" />}
          {copied ? 'Copied' : 'Copy link'}
        </Button>
        <Button variant="ghost" size="sm" onClick={onLeave}>
          <LogOut className="size-4" /> Leave
        </Button>
      </div>
    </div>
  );
}
