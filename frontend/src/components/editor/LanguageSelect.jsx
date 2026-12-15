import { ChevronDown } from 'lucide-react';
import { LANGUAGES } from '../../constants/languages.js';

export default function LanguageSelect({ value, onChange }) {
  return (
    <label className="relative inline-flex items-center">
      <span className="sr-only">Language</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        data-testid="language-select"
        className="h-9 cursor-pointer appearance-none rounded-xl border border-line bg-white/5 pr-9 pl-3 text-sm font-medium text-slate-100 transition hover:border-white/20 focus:border-indigo-400/60 focus:outline-none"
      >
        {LANGUAGES.map((l) => (
          <option key={l.id} value={l.id} className="bg-surface-2">
            {l.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 size-4 text-slate-400" aria-hidden="true" />
    </label>
  );
}
