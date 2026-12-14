import { CodeXml } from 'lucide-react';

/** Where the collaborative editor will go in Phase 3. */
export default function EditorPlaceholder() {
  return (
    <div className="flex min-h-[22rem] flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 bg-surface/50 p-8 text-center">
      <span className="grid size-12 place-items-center rounded-xl border border-indigo-400/20 bg-indigo-500/10 text-accent">
        <CodeXml className="size-6" />
      </span>
      <p className="mt-4 font-medium text-white">The shared code editor comes next</p>
      <p className="mt-1 max-w-sm text-sm text-slate-500">You are in the room and others can see you online. Live editing arrives in Phase 3.</p>
    </div>
  );
}
