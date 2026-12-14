import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Hash } from 'lucide-react';
import { parseRoomCode } from '../../lib/roomCode.js';
import { roomApi } from '../../services/api.js';
import Spinner from '../ui/Spinner.jsx';

export default function JoinRoomForm() {
  const navigate = useNavigate();
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (checking) return;
    const code = parseRoomCode(value);
    if (!code) {
      setError('Enter a 6-character room code like x7k2p9, or paste a room link.');
      return;
    }
    // Ask the backend first, so a typo shows a clear message instead of an empty room.
    setChecking(true);
    try {
      await roomApi.get(code);
      navigate(`/room/${code}`);
    } catch (err) {
      setError(err.code === 'ROOM_NOT_FOUND' ? 'No room with that code. It may have expired.' : err.message);
    } finally {
      setChecking(false);
    }
  };

  return (
    <form onSubmit={submit} className="w-full sm:w-auto" noValidate>
      <div className="flex h-12 items-center rounded-xl border border-line bg-white/5 pl-3 transition focus-within:border-indigo-400/60 focus-within:ring-4 focus-within:ring-indigo-500/15">
        <Hash className="size-4 shrink-0 text-slate-500" aria-hidden="true" />
        <input
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setError('');
          }}
          placeholder="Enter room code"
          aria-label="Room code or link"
          aria-invalid={Boolean(error)}
          className="h-full w-full min-w-0 bg-transparent px-2 font-mono text-sm text-white placeholder:font-sans placeholder:text-slate-500 focus:outline-none sm:w-44"
        />
        <button
          type="submit"
          disabled={checking}
          className="mr-1.5 grid size-9 shrink-0 place-items-center rounded-lg bg-white/10 text-white transition hover:bg-white/20 disabled:opacity-60"
          aria-label="Join room"
        >
          {checking ? <Spinner /> : <ArrowRight className="size-4" />}
        </button>
      </div>
      {error && (
        <p className="mt-2 max-w-xs text-left text-sm text-rose-300" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
