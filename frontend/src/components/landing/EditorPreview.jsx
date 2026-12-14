import { Play, Users } from 'lucide-react';

const LINES = [
  [['text-violet-300', 'function'], ['text-sky-300', ' fibonacci'], ['text-slate-300', '(n) {']],
  [['text-violet-300', '  if'], ['text-slate-300', ' (n < '], ['text-amber-300', '2'], ['text-slate-300', ') '], ['select:#f472b6', 'return n'], ['cursor:Ada:#f472b6'], ['text-slate-300', ';']],
  [['text-violet-300', '  return'], ['text-sky-300', ' fibonacci'], ['text-slate-300', '(n - '], ['text-amber-300', '1'], ['text-slate-300', ') + '], ['text-sky-300', 'fibonacci'], ['text-slate-300', '(n - '], ['text-amber-300', '2'], ['text-slate-300', ');']],
  [['text-slate-300', '}']],
  [],
  [['text-slate-500', '// Ada and Linus are editing live']],
  [['text-sky-300', 'console'], ['text-slate-300', '.'], ['text-sky-300', 'log'], ['text-slate-300', '(fibonacci('], ['text-amber-300', '10'], ['cursor:Linus:#34d399'], ['text-slate-300', '));']],
];

const PEOPLE = [
  { name: 'Ada', color: '#f472b6' },
  { name: 'Linus', color: '#34d399' },
  { name: 'You', color: '#818cf8' },
];

function Cursor({ name, color }) {
  return (
    <span className="relative inline-block w-0 align-top" aria-hidden="true">
      <span className="absolute top-1 h-5 w-0.5 animate-blink rounded-full" style={{ backgroundColor: color }} />
      <span
        className="absolute -top-3 left-0 rounded-[4px] rounded-bl-none px-1 py-0.5 font-sans text-[9px] leading-none font-semibold whitespace-nowrap text-white"
        style={{ backgroundColor: color }}
      >
        {name}
      </span>
    </span>
  );
}

/** A static, animated mock of the editor room for the landing page. */
export default function EditorPreview() {
  return (
    <div className="relative mx-auto w-full max-w-4xl animate-float">
      <div className="absolute -inset-4 rounded-[2rem] bg-gradient-to-tr from-indigo-500/25 via-violet-500/10 to-sky-500/20 blur-2xl" aria-hidden="true" />
      <div className="relative overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl shadow-black/50">
        {/* Window bar */}
        <div className="flex items-center justify-between border-b border-line bg-surface-2 px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="size-3 rounded-full bg-rose-400/80" />
            <span className="size-3 rounded-full bg-amber-400/80" />
            <span className="size-3 rounded-full bg-emerald-400/80" />
            <span className="ml-3 hidden font-mono text-xs text-slate-500 sm:inline">codesync.app/room/x7k2p9</span>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex -space-x-2">
              {PEOPLE.map((p) => (
                <span
                  key={p.name}
                  className="grid size-6 place-items-center rounded-full border-2 border-surface-2 text-[10px] font-bold text-white"
                  style={{ backgroundColor: p.color }}
                  title={p.name}
                >
                  {p.name[0]}
                </span>
              ))}
            </div>
            <span className="flex items-center gap-1.5 rounded-md bg-emerald-500/15 px-2 py-1 text-xs font-medium text-emerald-300">
              <Play className="size-3 fill-current" /> Run
            </span>
          </div>
        </div>

        <div className="grid sm:grid-cols-[1fr_15rem]">
          {/* Code */}
          <div className="relative overflow-hidden py-5 font-mono text-[12.5px] leading-7 sm:text-[13px]">
            {LINES.map((tokens, i) => (
              <div key={i} className="flex whitespace-pre">
                <span className="w-10 shrink-0 pr-4 text-right text-slate-600 select-none">{i + 1}</span>
                <span>
                  {tokens.map(([kind, text], j) => {
                    if (kind.startsWith('cursor:')) {
                      const [, name, color] = kind.split(':');
                      return <Cursor key={j} name={name} color={color} />;
                    }
                    if (kind.startsWith('select:')) {
                      const color = kind.split(':')[1];
                      return (
                        <span key={j} className="rounded-sm text-slate-100" style={{ backgroundColor: `${color}33` }}>
                          {text}
                        </span>
                      );
                    }
                    return (
                      <span key={j} className={kind}>
                        {text}
                      </span>
                    );
                  })}
                </span>
              </div>
            ))}
          </div>

          {/* Side panel */}
          <div className="hidden flex-col border-l border-line bg-surface-2/60 sm:flex">
            <div className="border-b border-line p-4">
              <p className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">Output</p>
              <p className="mt-2 font-mono text-sm text-emerald-300">55</p>
              <p className="mt-1 text-[11px] text-slate-500">Accepted · 0.04s</p>
            </div>
            <div className="flex-1 space-y-3 p-4">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                <Users className="size-3" /> Chat
              </p>
              <div className="text-xs">
                <span className="font-semibold text-pink-400">Ada</span>
                <p className="mt-1 rounded-lg rounded-tl-none bg-white/5 px-2.5 py-1.5 text-slate-300">Memoize it?</p>
              </div>
              <div className="text-xs">
                <span className="font-semibold text-emerald-400">Linus</span>
                <p className="mt-1 rounded-lg rounded-tl-none bg-white/5 px-2.5 py-1.5 text-slate-300">On it 👀</p>
              </div>
              <p className="text-[11px] text-slate-500 italic">Ada is typing…</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
