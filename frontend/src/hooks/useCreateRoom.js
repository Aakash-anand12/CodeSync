import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { roomApi } from '../services/api.js';
import { useToast } from '../components/ui/Toast.jsx';

/** Creates a room on the backend and opens it. Returns { createRoom, isCreating }. */
export function useCreateRoom() {
  const navigate = useNavigate();
  const toast = useToast();
  const [isCreating, setIsCreating] = useState(false);

  const createRoom = useCallback(async () => {
    if (isCreating) return;
    setIsCreating(true);
    try {
      const { roomId } = await roomApi.create();
      navigate(`/room/${roomId}`);
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setIsCreating(false);
    }
  }, [isCreating, navigate, toast]);

  return { createRoom, isCreating };
}
