import { MessageCircle, Users } from 'lucide-react';
import Avatar from './Avatar.jsx';

/** Online members. Click someone else to open a private chat with them. */
export default function MembersList({ members, selfId, unreadByPeer = {}, onMessage }) {
  return (
    <section className="rounded-2xl border border-line bg-surface p-5">
      <h2 className="flex items-center gap-2 text-sm font-semibold text-white">
        <Users className="size-4 text-accent" /> Online
        <span className="ml-auto rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-medium text-emerald-300" data-testid="member-count">
          {members.length}
        </span>
      </h2>
      <ul className="mt-4 space-y-1" data-testid="members">
        {members.map((m) => {
          const isSelf = m.id === selfId;
          const unread = unreadByPeer[m.id] ?? 0;
          const content = (
            <>
              <Avatar name={m.username} color={m.color} online />
              <span className="min-w-0 flex-1 truncate text-sm text-slate-200">
                {m.username}
                {isSelf && <span className="ml-1.5 text-slate-500">(you)</span>}
              </span>
              {!isSelf && unread > 0 && (
                <span className="rounded-full bg-fuchsia-500 px-2 py-0.5 text-[11px] font-semibold text-white" data-testid="member-unread">
                  {unread}
                </span>
              )}
              {!isSelf && unread === 0 && <MessageCircle className="size-4 text-slate-600 opacity-0 transition group-hover:opacity-100" aria-hidden="true" />}
            </>
          );
          return (
            <li key={m.id}>
              {isSelf ? (
                <div className="flex items-center gap-3 rounded-xl px-2 py-2">{content}</div>
              ) : (
                <button
                  type="button"
                  onClick={() => onMessage?.(m.id)}
                  title={`Send ${m.username} a private message`}
                  aria-label={`${m.username}: send a private message`}
                  className="group flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition hover:bg-white/5"
                >
                  {content}
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {members.length > 1 && <p className="mt-3 text-[11px] text-slate-500">Click a name to message them privately.</p>}
    </section>
  );
}
