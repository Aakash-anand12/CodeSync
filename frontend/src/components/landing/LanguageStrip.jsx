import Container from '../ui/Container.jsx';
import { LANGUAGES } from '../../constants/landing.js';

export default function LanguageStrip() {
  return (
    <section className="border-y border-line bg-surface/50 py-8">
      <Container className="flex flex-col items-center gap-5 sm:flex-row sm:justify-center sm:gap-10">
        <p className="text-sm text-slate-500">Write and run</p>
        <ul className="flex flex-wrap justify-center gap-3">
          {LANGUAGES.map((lang) => (
            <li key={lang.name} className="flex items-center gap-2.5 rounded-xl border border-line bg-white/[0.03] px-4 py-2">
              <span className="font-mono text-xs font-bold" style={{ color: lang.color }}>
                {lang.short}
              </span>
              <span className="text-sm text-slate-200">{lang.name}</span>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
