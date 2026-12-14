import { Users } from 'lucide-react';
import MessageList from './MessageList.jsx';
import Composer from './Composer.jsx';

export default function RoomChat({ messages, selfId, onSend, connected }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col" role="tabpanel" aria-label="Room chat">
      <p className="flex items-center gap-1.5 border-b border-line bg-indigo-500/[0.06] px-4 py-2 text-[11px] text-indigo-200/80">
        <Users className="size-3.5" /> Everyone in this room can see these messages
      </p>
      <MessageList messages={messages} selfId={selfId} testId="room-messages" empty="No messages yet. Say hi to the room 👋" />
      <Composer
        onSend={onSend}
        label="Message the room"
        placeholder="Message everyone…"
        disabled={!connected}
        disabledReason="Reconnecting… you can send again in a moment."
      />
    </div>
  );
}
