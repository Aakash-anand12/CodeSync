import { Hash, Lock } from 'lucide-react';
import { cn } from '../../lib/cn.js';
import RoomChat from './RoomChat.jsx';
import PrivateChat from './PrivateChat.jsx';

function Tab({ active, onClick, icon: Icon, label, unread, tone, testId }) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      data-testid={testId}
      className={cn(
        'flex flex-1 items-center justify-center gap-1.5 border-b-2 px-3 py-3 text-sm font-medium transition',
        active && tone === 'room' && 'border-indigo-400 text-white',
        active && tone === 'private' && 'border-fuchsia-400 text-white',
        !active && 'border-transparent text-slate-500 hover:text-slate-300',
      )}
    >
      <Icon className="size-4" />
      {label}
      {unread > 0 && (
        <span
          className={cn('rounded-full px-1.5 py-0.5 text-[10px] leading-none font-semibold text-white', tone === 'room' ? 'bg-indigo-500' : 'bg-fuchsia-500')}
          aria-label={`${unread} unread`}
        >
          {unread}
        </span>
      )}
    </button>
  );
}

/** Room chat and private chat, as two clearly separated tabs. */
export default function ChatPanel({ chat, selfId, connected }) {
  return (
    <section className="flex h-[30rem] flex-col overflow-hidden rounded-2xl border border-line bg-surface" aria-label="Chat">
      <div className="flex border-b border-line" role="tablist">
        <Tab active={chat.tab === 'room'} onClick={chat.showRoom} icon={Hash} label="Room" unread={chat.unreadRoom} tone="room" testId="tab-room" />
        <Tab active={chat.tab === 'private'} onClick={chat.showPrivate} icon={Lock} label="Private" unread={chat.unreadPrivate} tone="private" testId="tab-private" />
      </div>
      {chat.tab === 'room' ? (
        <RoomChat messages={chat.roomMessages} selfId={selfId} onSend={chat.sendRoomMessage} connected={connected} />
      ) : (
        <PrivateChat
          peers={chat.peers}
          activePeer={chat.activePeer}
          thread={chat.activeThread}
          selfId={selfId}
          onOpen={chat.openPrivate}
          onBack={chat.closePrivate}
          onSend={chat.sendPrivateMessage}
          connected={connected}
        />
      )}
    </section>
  );
}
