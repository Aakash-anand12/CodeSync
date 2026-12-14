import Container from '../ui/Container.jsx';
import SectionHeading from '../ui/SectionHeading.jsx';
import { TECH_STACK } from '../../constants/landing.js';

export default function TechStack() {
  return (
    <section id="tech" className="scroll-mt-20 py-24 sm:py-32">
      <Container>
        <SectionHeading
          eyebrow="Under the hood"
          title="Built on real-time engineering"
          text="WebSockets, CRDTs and sandboxed execution, wrapped in a fast, polished UI."
        />
        <div className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {TECH_STACK.map(({ group, items }) => (
            <div key={group} className="rounded-2xl border border-line bg-surface p-6">
              <p className="text-xs font-semibold tracking-widest text-slate-500 uppercase">{group}</p>
              <ul className="mt-4 flex flex-wrap gap-2">
                {items.map((item) => (
                  <li key={item} className="rounded-lg border border-line bg-white/[0.03] px-2.5 py-1 text-sm text-slate-200">
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
}
