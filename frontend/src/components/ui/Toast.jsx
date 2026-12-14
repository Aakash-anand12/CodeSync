import { createContext, useCallback, useContext, useState } from 'react';
import { AlertCircle, CheckCircle2, Info } from 'lucide-react';
import { cn } from '../../lib/cn.js';
import { uid } from '../../lib/uid.js';

const ToastContext = createContext(() => {});

/** toast('Saved', 'success' | 'error' | 'info') */
export const useToast = () => useContext(ToastContext);

const TONES = {
  info: { icon: Info, className: 'border-indigo-400/25 text-indigo-100' },
  success: { icon: CheckCircle2, className: 'border-emerald-400/25 text-emerald-100' },
  error: { icon: AlertCircle, className: 'border-rose-400/30 text-rose-100' },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const toast = useCallback((message, tone = 'info') => {
    const id = uid();
    setToasts((list) => [...list.slice(-3), { id, message, tone }]);
    setTimeout(() => setToasts((list) => list.filter((t) => t.id !== id)), 3500);
  }, []);

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-5 z-50 flex flex-col items-center gap-2 px-4" aria-live="polite">
        {toasts.map(({ id, message, tone }) => {
          const { icon: Icon, className } = TONES[tone] ?? TONES.info;
          return (
            <div key={id} role="status" className={cn('flex animate-fade-up items-center gap-2 rounded-xl border bg-surface-2/95 px-4 py-2.5 text-sm shadow-xl shadow-black/40 backdrop-blur', className)}>
              <Icon className="size-4 shrink-0" />
              {message}
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
