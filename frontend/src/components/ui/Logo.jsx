import { Link } from 'react-router-dom';
import { cn } from '../../lib/cn.js';

/** Brand mark. `credit` adds the small developer line under the name (used in the navbar). */
export default function Logo({ className, credit = false }) {
  return (
    <Link to="/" className={cn('flex items-center gap-2.5 font-semibold tracking-tight text-white', className)} aria-label="CodeSync home">
      <span className="grid size-8 place-items-center rounded-lg bg-gradient-to-br from-indigo-400 to-indigo-600 shadow-lg shadow-indigo-500/30">
        <svg viewBox="0 0 32 32" className="size-5" aria-hidden="true">
          <path d="M12 10l-6 6 6 6M20 10l6 6-6 6" stroke="#fff" strokeWidth="2.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      {credit ? (
        <span className="flex flex-col">
          <span className="text-lg leading-tight">
            Code<span className="text-accent">Sync</span>
          </span>
          <span className="text-[11px] font-normal leading-tight tracking-normal text-slate-500">Developed by Aakash Anand</span>
        </span>
      ) : (
        <span className="text-lg">
          Code<span className="text-accent">Sync</span>
        </span>
      )}
    </Link>
  );
}
