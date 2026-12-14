import { useState } from 'react';
import { SendHorizontal } from 'lucide-react';
import { cn } from '../../lib/cn.js';

const MAX = 500;

/** Message input with Enter-to-send. `onSend` returns the server reply ({ ok } or { ok: false, error }). */
export default function Composer({ onSend, placeholder, disabled, disabledReason, accent = 'indigo', label }) {
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    const value = text.trim();
    if (!value || sending || disabled) return;
    setSending(true);
    const res = await onSend(value);
    setSending(false);
    if (res?.ok) {
      setText('');
      setError('');
    } else {
      setError(res?.error?.message ?? 'Message not sent.');
    }
  };

  return (
    <form onSubmit={submit} className="border-t border-line p-3">
      {(error || (disabled && disabledReason)) && (
        <p role="alert" className="mb-2 text-xs text-rose-300">
          {disabled ? disabledReason : error}
        </p>
      )}
      <div className="flex gap-2">
        <input
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            if (error) setError('');
          }}
          maxLength={MAX}
          disabled={disabled}
          placeholder={placeholder}
          aria-label={label}
          className={cn(
            'h-10 min-w-0 flex-1 rounded-xl border border-line bg-ink px-3 text-sm text-white placeholder:text-slate-600 focus:outline-none disabled:opacity-50',
            accent === 'violet' ? 'focus:border-fuchsia-400/60' : 'focus:border-indigo-400/60',
          )}
        />
        <button
          type="submit"
          disabled={disabled || sending || !text.trim()}
          aria-label="Send message"
          className={cn(
            'grid size-10 shrink-0 place-items-center rounded-xl text-white transition disabled:opacity-40',
            accent === 'violet' ? 'bg-fuchsia-600 hover:bg-fuchsia-500' : 'bg-accent-strong hover:bg-indigo-400',
          )}
        >
          <SendHorizontal className="size-4" />
        </button>
      </div>
    </form>
  );
}
