import { ArrowLeft, Lock, MessageCircle } from 'lucide-react';
import MessageList from './MessageList.jsx';
import Composer from './Composer.jsx';
import Avatar from '../room/Avatar.jsx';

function ConversationList({ peers, onOpen }) {
  if (peers.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-6 py-10 text-center">
        <MessageCircle className="size-8 text-slate-600" />
        <p className="mt-3 text-sm text-slate-400">Nobody else is here yet.</p>
        <p className="mt-1 text-xs text-slate-500">When someone joins, click their name to message them privately.</p>
      </div>
    );
  }
  return (
    <ul className="min-h-0 flex-1 overflow-y-auto p-2" data-testid="private-conversations">
      {peers.map((p) => (
        <li key={p.id}>
          <button
            type="button"
            onClick={() => onOpen(p.id)}
            className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition hover:bg-white/5"
          >
            <Avatar name={p.username} color={p.color} online={p.online} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm text-slate-200">{p.username}</span>
              <span className="block truncate text-xs text-slate-500">
                {p.last ? p.last.text : p.online ? 'Start a private chat' : 'Offline'}
              </span>
            </span>
            {p.unread > 0 && (
              <span className="rounded-full bg-fuchsia-500 px-2 py-0.5 text-[11px] font-semibold text-white" aria-label={`${p.unread} unread`}>
                {p.unread}
              </span>
            )}
          </button>
        </li>
      ))}
    </ul>
  );
}

export default function PrivateChat({ peers, activePeer, thread, selfId, onOpen, onBack, onSend, connected }) {
  if (!activePeer) {
    return (
      <div className="flex min-h-0 flex-1 flex-col" role="tabpanel" aria-label="Private messages">
        <p className="flex items-center gap-1.5 border-b border-line bg-fuchsia-500/[0.06] px-4 py-2 text-[11px] text-fuchsia-200/80">
          <Lock className="size-3.5" /> Private chats are only seen by the two people in them
        </p>
        <ConversationList peers={peers} onOpen={onOpen} />
      </div>
    );
  }

  const offlineReason = !connected
    ? 'Reconnecting… you can send again in a moment.'
    : `${activePeer.username} is offline. You can send again when they are back.`;

  return (
    <div className="flex min-h-0 flex-1 flex-col" role="tabpanel" aria-label={`Private chat with ${activePeer.username}`}>
      <div className="flex items-center gap-3 border-b border-fuchsia-400/20 bg-fuchsia-500/[0.07] px-3 py-2.5">
        <button type="button" onClick={onBack} className="grid size-8 place-items-center rounded-lg text-slate-400 hover:bg-white/5 hover:text-white" aria-label="Back to private chats">
          <ArrowLeft className="size-4" />
        </button>
        <Avatar name={activePeer.username} color={activePeer.color} online={activePeer.online} size="size-8" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-white" data-testid="private-header">
            {activePeer.username}
          </p>
          <p className="flex items-center gap-1 text-[11px] text-fuchsia-200/70">
            <Lock className="size-3" /> Private · {activePeer.online ? 'online' : 'offline'}
          </p>
        </div>
      </div>
      <MessageList
        messages={thread}
        selfId={selfId}
        variant="private"
        testId="private-messages"
        empty={`Only you and ${activePeer.username} can see this conversation.`}
      />
      <Composer
        onSend={onSend}
        accent="violet"
        label={`Private message to ${activePeer.username}`}
        placeholder={`Message ${activePeer.username} privately…`}
        disabled={!connected || !activePeer.online}
        disabledReason={offlineReason}
      />
    </div>
  );
}
