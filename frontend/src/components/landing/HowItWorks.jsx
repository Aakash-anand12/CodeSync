import Container from '../ui/Container.jsx';
import SectionHeading from '../ui/SectionHeading.jsx';
import { STEPS } from '../../constants/landing.js';

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-20 border-t border-line bg-surface/40 py-24 sm:py-32">
      <Container>
        <SectionHeading eyebrow="How it works" title="From idea to shared code in 10 seconds" />
        <ol className="relative mt-16 grid gap-10 md:grid-cols-3 md:gap-6">
          <div
            className="absolute top-7 right-[16%] left-[16%] hidden h-px bg-gradient-to-r from-transparent via-indigo-400/40 to-transparent md:block"
            aria-hidden="true"
          />
          {STEPS.map(({ icon: Icon, title, text }, i) => (
            <li key={title} className="relative flex flex-col items-center text-center">
              <span className="relative grid size-14 place-items-center rounded-2xl border border-indigo-400/30 bg-ink text-accent shadow-lg shadow-indigo-500/10">
                <Icon className="size-6" />
                <span className="absolute -top-2 -right-2 grid size-6 place-items-center rounded-full bg-accent-strong text-xs font-bold text-white">
                  {i + 1}
                </span>
              </span>
              <h3 className="mt-6 text-lg font-semibold text-white">{title}</h3>
              <p className="mt-2 max-w-xs text-sm leading-relaxed text-slate-400">{text}</p>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
}
