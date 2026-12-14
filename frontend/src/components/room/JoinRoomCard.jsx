import { useState } from 'react';
import { ArrowRight, Hash } from 'lucide-react';
import Button from '../ui/Button.jsx';
import Spinner from '../ui/Spinner.jsx';
import { USERNAME_MAX, getSavedUsername, validateUsername } from '../../lib/session.js';

/** Asks for a name before joining a room. `serverError` shows errors such as "name taken". */
export default function JoinRoomCard({ roomId, onJoin, joining, serverError, onEdit }) {
  const [name, setName] = useState(getSavedUsername);
  const [touched, setTouched] = useState(false);
  const localError = validateUsername(name);
  const shownError = (touched && localError) || serverError;

  const submit = (e) => {
    e.preventDefault();
    setTouched(true);
    if (!localError && !joining) onJoin(name.trim().replace(/\s+/g, ' '));
  };

  return (
    <div className="mx-auto w-full max-w-md">
      <form onSubmit={submit} noValidate className="relative overflow-hidden rounded-2xl border border-line bg-surface p-7 shadow-2xl shadow-black/40">
        <div className="absolute -top-24 -right-24 size-56 rounded-full bg-indigo-500/15 blur-3xl" aria-hidden="true" />
        <div className="relative">
          <p className="flex items-center gap-1.5 text-xs font-semibold tracking-widest text-slate-500 uppercase">
            <Hash className="size-3.5" /> Joining room
          </p>
          <h1 className="mt-2 font-mono text-3xl font-semibold tracking-wider text-white">{roomId}</h1>
          <p className="mt-2 text-sm text-slate-400">Pick a name so others know who you are. No sign-up needed.</p>

          <label htmlFor="username" className="mt-7 block text-sm font-medium text-slate-300">
            Your name
          </label>
          <input
            id="username"
            autoFocus
            autoComplete="nickname"
            maxLength={USERNAME_MAX}
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              onEdit?.(); // clear a server error such as "name taken" once the name changes
            }}
            onBlur={() => setTouched(true)}
            placeholder="e.g. Ada"
            aria-invalid={Boolean(shownError)}
            aria-describedby="username-error"
            className="mt-2 h-12 w-full rounded-xl border border-line bg-ink px-4 text-white placeholder:text-slate-600 focus:border-indigo-400/60 focus:ring-4 focus:ring-indigo-500/15 focus:outline-none"
          />
          <p id="username-error" role="alert" className="mt-2 min-h-5 text-sm text-rose-300">
            {shownError}
          </p>

          <Button type="submit" size="lg" className="mt-3 w-full" disabled={joining}>
            {joining ? <Spinner className="size-5" /> : null}
            {joining ? 'Joining…' : 'Join room'}
            {!joining && <ArrowRight className="size-5" />}
          </Button>
        </div>
      </form>
    </div>
  );
}
