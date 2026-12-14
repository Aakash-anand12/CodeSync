import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Construction } from 'lucide-react';
import Button from '../components/ui/Button.jsx';
import Container from '../components/ui/Container.jsx';

/** Temporary page so room links work. The real editor room arrives in Phase 2. */
export default function RoomPlaceholderPage() {
  const { roomId } = useParams();
  return (
    <Container className="flex min-h-[80vh] flex-col items-center justify-center pt-16 text-center">
      <span className="grid size-14 place-items-center rounded-2xl border border-amber-400/20 bg-amber-500/10 text-amber-300">
        <Construction className="size-6" />
      </span>
      <p className="mt-6 text-sm text-slate-500">Room</p>
      <h1 className="mt-1 font-mono text-3xl font-semibold text-white">{roomId}</h1>
      <p className="mt-4 max-w-md text-slate-400">The live editor room is coming in the next phase. Routing works, so this link will open the room once it is built.</p>
      <Button as={Link} to="/" variant="secondary" className="mt-8">
        <ArrowLeft className="size-4" /> Back home
      </Button>
    </Container>
  );
}
