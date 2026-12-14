import { Link } from 'react-router-dom';
import Button from '../ui/Button.jsx';

/** Full-page message for room states such as "not found" or "server unreachable". */
export default function RoomMessage({ icon: Icon, tone = 'rose', title, text, children }) {
  const tones = {
    rose: 'border-rose-400/20 bg-rose-500/10 text-rose-300',
    amber: 'border-amber-400/20 bg-amber-500/10 text-amber-300',
  };
  return (
    <div className="mx-auto flex max-w-md flex-col items-center text-center">
      <span className={`grid size-14 place-items-center rounded-2xl border ${tones[tone]}`}>
        <Icon className="size-6" />
      </span>
      <h1 className="mt-6 text-2xl font-semibold text-white">{title}</h1>
      <p className="mt-2 text-slate-400">{text}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        {children}
        <Button as={Link} to="/" variant="secondary">
          Back home
        </Button>
      </div>
    </div>
  );
}
