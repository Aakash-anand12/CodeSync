import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { SearchX, WifiOff } from 'lucide-react';
import Container from '../components/ui/Container.jsx';
import Button from '../components/ui/Button.jsx';
import Spinner from '../components/ui/Spinner.jsx';
import { useToast } from '../components/ui/Toast.jsx';
import JoinRoomCard from '../components/room/JoinRoomCard.jsx';
import RoomHeader from '../components/room/RoomHeader.jsx';
import MembersList from '../components/room/MembersList.jsx';
import ActivityFeed from '../components/room/ActivityFeed.jsx';
import EditorPanel from '../components/editor/EditorPanel.jsx';
import RoomMessage from '../components/room/RoomMessage.jsx';
import ChatPanel from '../components/chat/ChatPanel.jsx';
import { useRoomConnection } from '../hooks/useRoomConnection.js';
import { useCreateRoom } from '../hooks/useCreateRoom.js';
import { useChat } from '../hooks/useChat.js';
import { useCollaboration } from '../hooks/useCollaboration.js';
import { isValidRoomCode } from '../lib/roomCode.js';
import { saveUsername } from '../lib/session.js';
import { roomApi } from '../services/api.js';
import { uid } from '../lib/uid.js';

/**
 * Keyed by room id, so moving from one room to another (for example with the navbar's
 * "Create room" button) starts with a clean state and a fresh connection.
 */
export default function RoomPage() {
  const { roomId: rawRoomId = '' } = useParams();
  return <Room key={rawRoomId.toLowerCase()} rawRoomId={rawRoomId} />;
}

function Room({ rawRoomId }) {
  const roomId = rawRoomId.toLowerCase();
  const navigate = useNavigate();
  const toast = useToast();
  const { createRoom, isCreating } = useCreateRoom();

  // 'checking' -> 'ready' | 'not-found' | 'unreachable'
  const [lookup, setLookup] = useState(isValidRoomCode(roomId) ? 'checking' : 'not-found');
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState('');
  const [activity, setActivity] = useState([]);

  const addActivity = useCallback((text, color = '#64748b') => {
    setActivity((list) => [{ id: uid(), text, color, at: Date.now() }, ...list].slice(0, 50));
  }, []);

  const onActivity = useCallback(
    (event) => {
      if (event.type === 'joined') {
        addActivity(`${event.member.username} joined`, event.member.color);
        toast(`${event.member.username} joined the room`, 'info');
      } else if (event.type === 'left') {
        const how = event.reason === 'disconnected' ? 'disconnected' : 'left';
        addActivity(`${event.member.username} ${how}`, event.member.color);
        toast(`${event.member.username} ${how}`, 'info');
      } else if (event.type === 'reconnected') {
        toast('Reconnected', 'success');
      }
    },
    [addActivity, toast],
  );

  const { status, self, members, error, join, leave, socket, history, joinCount } = useRoomConnection(roomId, { onActivity });
  const collab = useCollaboration({ socket, joinCount, self });
  const chat = useChat({
    socket,
    self,
    members,
    history,
    onPrivateNotice: useCallback((peer) => toast(`New private message from ${peer.username}`, 'info'), [toast]),
  });

  const checkRoom = useCallback(async () => {
    if (!isValidRoomCode(roomId)) return setLookup('not-found');
    setLookup('checking');
    try {
      await roomApi.get(roomId);
      setLookup('ready');
    } catch (err) {
      setLookup(err.code === 'ROOM_NOT_FOUND' || err.code === 'INVALID_ROOM_ID' ? 'not-found' : 'unreachable');
    }
    return undefined;
  }, [roomId]);

  useEffect(() => {
    checkRoom();
    setActivity([]);
    setJoinError('');
  }, [checkRoom]);

  const handleJoin = async (username) => {
    setJoining(true);
    setJoinError('');
    const res = await join(username);
    setJoining(false);
    if (res.ok) {
      saveUsername(username);
      addActivity('You joined the room', '#818cf8');
    } else if (res.error.code === 'ROOM_NOT_FOUND') {
      setLookup('not-found');
    } else {
      setJoinError(res.error.message);
    }
  };

  const handleLeave = () => {
    leave();
    navigate('/');
  };

  let content;
  if (lookup === 'checking') {
    content = (
      <div className="flex items-center justify-center gap-3 text-slate-400">
        <Spinner className="size-5" /> Finding room…
      </div>
    );
  } else if (lookup === 'not-found') {
    content = (
      <RoomMessage icon={SearchX} title="Room not found" text={`There is no room "${rawRoomId}". It may have expired after everyone left.`}>
        <Button onClick={createRoom} disabled={isCreating}>
          Create a new room
        </Button>
      </RoomMessage>
    );
  } else if (lookup === 'unreachable') {
    content = (
      <RoomMessage icon={WifiOff} tone="amber" title="Can't reach the server" text="The CodeSync backend is not responding. Make sure it is running, then try again.">
        <Button onClick={checkRoom}>Try again</Button>
      </RoomMessage>
    );
  } else if (status === 'error') {
    content = (
      <RoomMessage icon={WifiOff} title="Disconnected from the room" text={error?.message ?? 'The connection was lost.'}>
        <Button onClick={() => window.location.reload()}>Rejoin</Button>
      </RoomMessage>
    );
  } else if (!self) {
    content = <JoinRoomCard roomId={roomId} onJoin={handleJoin} joining={joining} serverError={joinError} onEdit={() => setJoinError('')} />;
  } else {
    content = (
      <div className="flex flex-col gap-5">
        <RoomHeader roomId={roomId} status={status} onLeave={handleLeave} />
        <div className="grid gap-5 lg:grid-cols-[1fr_22rem]">
          <EditorPanel roomId={roomId} collab={collab} connected={status === 'connected'} />
          <aside className="flex flex-col gap-5">
            <MembersList members={members} selfId={self.id} unreadByPeer={chat.unreadByPeer} onMessage={chat.openPrivate} />
            <ChatPanel chat={chat} selfId={self.id} connected={status === 'connected'} />
            <ActivityFeed items={activity} />
          </aside>
        </div>
      </div>
    );
  }

  return (
    <section className="relative min-h-[80vh] overflow-hidden pt-28 pb-16">
      <div className="bg-grid absolute inset-0 opacity-50" aria-hidden="true" />
      <Container className="relative">{content}</Container>
    </section>
  );
}
