import { cn } from '../../lib/cn.js';

const initials = (name) =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

/** Coloured initials with an optional online dot. */
export default function Avatar({ name, color, online, size = 'size-9' }) {
  return (
    <span className="relative shrink-0">
      <span className={cn('grid place-items-center rounded-full text-xs font-bold text-white', size)} style={{ backgroundColor: color }}>
        {initials(name)}
      </span>
      {online !== undefined && (
        <span className={cn('absolute -right-0.5 -bottom-0.5 size-3 rounded-full border-2 border-surface', online ? 'bg-emerald-400' : 'bg-slate-500')} />
      )}
    </span>
  );
}
