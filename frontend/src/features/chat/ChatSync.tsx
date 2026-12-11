import { useCallback, useEffect } from 'react';

import { useAuth } from '@/features/auth/AuthContext';
import { chatStore } from '@/features/chat/chatStore';
import { useRealtimeEvent, useRealtimeRefresh } from '@/features/realtime/RealtimeProvider';

/**
 * Keeps the chat store in step with the signed-in user: loads threads on
 * sign-in, applies socket events, and resyncs after reconnects or when the
 * app comes back to the foreground. Renders nothing; mount once.
 */
export function ChatSync() {
  const { status, user } = useAuth();
  const enabled = status === 'signedIn' && !!user && user.role !== 'admin';
  const userId = enabled ? user.id : null;

  useEffect(() => {
    chatStore.reset(userId);
    if (userId !== null) void chatStore.refreshList();
  }, [userId]);

  const onMessage = useCallback(
    (envelope: { data: Parameters<typeof chatStore.applyMessageCreated>[0] }) =>
      chatStore.applyMessageCreated(envelope.data),
    [],
  );
  const onRead = useCallback(
    (envelope: { data: Parameters<typeof chatStore.applyThreadRead>[0] }) =>
      chatStore.applyThreadRead(envelope.data),
    [],
  );
  useRealtimeEvent('chat.message_created', onMessage, enabled);
  useRealtimeEvent('chat.thread_read', onRead, enabled);
  // No events of its own: fires on (re)connect and when the app returns to the foreground.
  useRealtimeRefresh([], chatStore.resync, enabled);

  return null;
}
