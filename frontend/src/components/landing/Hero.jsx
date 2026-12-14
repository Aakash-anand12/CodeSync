import { Plus, Sparkles } from 'lucide-react';
import Button from '../ui/Button.jsx';
import Container from '../ui/Container.jsx';
import JoinRoomForm from './JoinRoomForm.jsx';
import EditorPreview from './EditorPreview.jsx';
import { SITE } from '../../constants/site.js';
import { useCreateRoom } from '../../hooks/useCreateRoom.js';

export default function Hero() {
  const { createRoom, isCreating } = useCreateRoom();

  return (
    <section className="relative overflow-hidden pt-32 pb-20 sm:pt-40 sm:pb-28">
      <div className="bg-grid absolute inset-0" aria-hidden="true" />
      <div
        className="absolute top-0 left-1/2 h-[32rem] w-[56rem] -translate-x-1/2 rounded-full bg-indigo-600/20 blur-[120px]"
        aria-hidden="true"
      />

      <Container className="relative">
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex animate-fade-up items-center gap-2 rounded-full border border-indigo-400/20 bg-indigo-500/10 px-3.5 py-1.5 text-xs font-medium text-indigo-200">
            <Sparkles className="size-3.5" /> No sign-up. No database. Just a link.
          </span>

          <h1 className="mt-7 animate-fade-up text-5xl font-extrabold tracking-tight text-white [animation-delay:80ms] sm:text-6xl lg:text-7xl">
            Code together,
            <br />
            <span className="text-gradient">in real time.</span>
          </h1>

          <p className="mx-auto mt-6 max-w-xl animate-fade-up text-lg leading-relaxed text-slate-400 [animation-delay:160ms]">
            {SITE.description}
          </p>

          <div className="mt-10 flex animate-fade-up flex-col items-stretch justify-center gap-3 [animation-delay:240ms] sm:flex-row sm:items-start">
            <Button size="lg" onClick={createRoom} disabled={isCreating}>
              <Plus className="size-5" /> Create room
            </Button>
            <JoinRoomForm />
          </div>
        </div>

        <div className="mt-16 animate-fade-up [animation-delay:360ms] sm:mt-20">
          <EditorPreview />
        </div>
      </Container>
    </section>
  );
}
