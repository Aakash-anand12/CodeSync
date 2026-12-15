import { useEffect, useRef } from 'react';
import { AlertTriangle } from 'lucide-react';
import Button from './Button.jsx';

/**
 * Small modal for "are you sure?" questions.
 * actions: [{ label, onClick, variant }] shown after Cancel. Escape or the backdrop cancels.
 */
export default function ConfirmDialog({ open, title, message, actions, onCancel }) {
  const cancelRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    cancelRef.current?.focus();
    const onKey = (e) => e.key === 'Escape' && onCancel();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm" onMouseDown={onCancel}>
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-message"
        className="w-full max-w-sm animate-fade-up rounded-2xl border border-line bg-surface-2 p-6 shadow-2xl"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <span className="grid size-10 place-items-center rounded-xl border border-amber-400/20 bg-amber-500/10 text-amber-300">
          <AlertTriangle className="size-5" />
        </span>
        <h2 id="confirm-title" className="mt-4 text-lg font-semibold text-white">
          {title}
        </h2>
        <p id="confirm-message" className="mt-1.5 text-sm text-slate-400">
          {message}
        </p>
        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <Button ref={cancelRef} variant="ghost" size="sm" onClick={onCancel}>
            Cancel
          </Button>
          {actions.map((a) => (
            <Button key={a.label} variant={a.variant ?? 'primary'} size="sm" onClick={a.onClick}>
              {a.label}
            </Button>
          ))}
        </div>
      </div>
    </div>
  );
}
