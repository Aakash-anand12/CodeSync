import { useEffect, useRef } from 'react';
import { cn } from '../../lib/cn.js';

const time = (at) => new Date(at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

/** Chat bubbles. `variant="private"` uses the private-chat colours. */
export default function MessageList({ messages, selfId, variant = 'room', empty, testId }) {
  const listRef = useRef(null);

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length]);

  return (
    <div ref={listRef} className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-3" data-testid={testId}>
      {messages.length === 0 && <p className="py-8 text-center text-sm text-slate-500">{empty}</p>}
      {messages.map((m) => {
        const mine = m.from.id === selfId;
        return (
          <div key={m.id} className={cn('flex flex-col', mine ? 'items-end' : 'items-start')}>
            <span className="mb-1 text-[11px] text-slate-500">
              <span className="font-medium" style={{ color: m.from.color }}>
                {mine ? 'You' : m.from.username}
              </span>{' '}
              · {time(m.at)}
            </span>
            <p
              className={cn(
                'max-w-[85%] rounded-2xl px-3 py-2 text-sm break-words whitespace-pre-wrap',
                mine && variant === 'room' && 'rounded-br-sm bg-accent-strong text-white',
                mine && variant === 'private' && 'rounded-br-sm bg-fuchsia-600 text-white',
                !mine && variant === 'room' && 'rounded-bl-sm bg-white/[0.07] text-slate-200',
                !mine && variant === 'private' && 'rounded-bl-sm border border-fuchsia-400/20 bg-fuchsia-500/10 text-slate-100',
              )}
            >
              {m.text}
            </p>
          </div>
        );
      })}
    </div>
  );
}
