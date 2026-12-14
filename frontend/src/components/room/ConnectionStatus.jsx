import { cn } from '../../lib/cn.js';

const STATES = {
  connected: { label: 'Connected', dot: 'bg-emerald-400', text: 'text-emerald-300' },
  connecting: { label: 'Connecting…', dot: 'bg-amber-400 animate-pulse', text: 'text-amber-300' },
  reconnecting: { label: 'Reconnecting…', dot: 'bg-amber-400 animate-pulse', text: 'text-amber-300' },
  error: { label: 'Disconnected', dot: 'bg-rose-400', text: 'text-rose-300' },
  idle: { label: 'Offline', dot: 'bg-slate-500', text: 'text-slate-400' },
};

export default function ConnectionStatus({ status }) {
  const s = STATES[status] ?? STATES.idle;
  return (
    <span className={cn('inline-flex items-center gap-2 rounded-full border border-line bg-white/5 px-3 py-1 text-xs font-medium', s.text)} data-testid="connection-status">
      <span className={cn('size-2 rounded-full', s.dot)} />
      {s.label}
    </span>
  );
}
