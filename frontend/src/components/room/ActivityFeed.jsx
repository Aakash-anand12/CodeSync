import { Activity } from 'lucide-react';

const time = (at) => new Date(at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

export default function ActivityFeed({ items }) {
  return (
    <section className="rounded-2xl border border-line bg-surface p-5">
      <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
        <Activity className="size-4 text-accent" /> Activity
      </h2>
      {items.length === 0 ? (
        <p className="mt-3 text-sm text-slate-500">Joins and leaves will show up here.</p>
      ) : (
        <ul className="mt-3 max-h-56 space-y-2 overflow-y-auto pr-1" data-testid="activity">
          {items.map((item) => (
            <li key={item.id} className="flex items-baseline gap-2 text-sm">
              <span className="size-1.5 shrink-0 translate-y-[-2px] rounded-full" style={{ backgroundColor: item.color }} />
              <span className="min-w-0 flex-1 text-slate-300">{item.text}</span>
              <span className="shrink-0 text-xs text-slate-600">{time(item.at)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
