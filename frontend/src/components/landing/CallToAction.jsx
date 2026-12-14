import { ArrowRight } from 'lucide-react';
import Button from '../ui/Button.jsx';
import Container from '../ui/Container.jsx';
import { useCreateRoom } from '../../hooks/useCreateRoom.js';

export default function CallToAction() {
  const { createRoom, isCreating } = useCreateRoom();
  return (
    <section className="pb-24 sm:pb-32">
      <Container>
        <div className="relative overflow-hidden rounded-3xl border border-indigo-400/20 bg-gradient-to-br from-indigo-600/30 via-surface to-violet-600/20 px-6 py-16 text-center sm:px-16">
          <div className="bg-grid absolute inset-0 opacity-60" aria-hidden="true" />
          <div className="relative">
            <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">Ready to code together?</h2>
            <p className="mx-auto mt-4 max-w-md text-slate-300">Spin up a room in one click and send the link to your team.</p>
            <Button size="lg" className="mt-8" onClick={createRoom} disabled={isCreating}>
              Start coding now <ArrowRight className="size-5" />
            </Button>
          </div>
        </div>
      </Container>
    </section>
  );
}
