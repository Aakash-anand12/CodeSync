import Container from '../ui/Container.jsx';
import SectionHeading from '../ui/SectionHeading.jsx';
import { FEATURES } from '../../constants/landing.js';

export default function Features() {
  return (
    <section id="features" className="scroll-mt-20 py-24 sm:py-32">
      <Container>
        <SectionHeading
          eyebrow="Features"
          title="Everything you need to pair program"
          text="Like a shared doc, but built for code: a real editor, live presence and one-click execution."
        />
        <div className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <article
              key={title}
              className="group relative overflow-hidden rounded-2xl border border-line bg-surface p-6 transition duration-300 hover:-translate-y-1 hover:border-indigo-400/30"
            >
              <div
                className="absolute -top-16 -right-16 size-40 rounded-full bg-indigo-500/10 opacity-0 blur-2xl transition duration-300 group-hover:opacity-100"
                aria-hidden="true"
              />
              <span className="grid size-11 place-items-center rounded-xl border border-indigo-400/20 bg-indigo-500/10 text-accent">
                <Icon className="size-5" />
              </span>
              <h3 className="mt-5 font-semibold text-white">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">{text}</p>
            </article>
          ))}
        </div>
      </Container>
    </section>
  );
}
