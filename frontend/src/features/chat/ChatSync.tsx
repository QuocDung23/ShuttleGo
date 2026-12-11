import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'expo-router';

import { notificationRepository } from '@/data/repositories/notificationRepository';
import { useAuth } from '@/features/auth/AuthContext';
import { chatStore } from '@/features/chat/chatStore';
import { useRealtimeEvent, useRealtimeRefresh } from '@/features/realtime/RealtimeProvider';

/**
 * Keeps the chat store in step with the signed-in user: loads threads on
 * sign-in, applies socket events, and resyncs after reconnects or when the
 * app comes back to the foreground. Renders nothing; mount once.
 */
export function ChatSync() {
  const router = useRouter();
  const { status, user } = useAuth();
  const enabled = status === 'signedIn' && !!user && user.role !== 'admin';
  const userId = enabled ? user.id : null;
  const [pendingNotification, setPendingNotification] = useState<{
    threadId: string;
    notificationId: number | null;
  } | null>(null);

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

  useEffect(() => {
    let disposed = false;
    let handledRequestId: string | null = null;
    let subscription: { remove: () => void } | undefined;
    const openThread = (response: import('expo-notifications').NotificationResponse) => {
      const data = response.notification.request.content.data;
      const threadId = data?.chatThreadId ?? data?.threadId;
      if (threadId === undefined || threadId === null || String(threadId) === '') return;
      const requestId = response.notification.request.identifier;
      if (requestId === handledRequestId) return;
      handledRequestId = requestId;
      const notificationId = Number(data?.notificationId);
      setPendingNotification({
        threadId: String(threadId),
        notificationId: Number.isInteger(notificationId) && notificationId > 0 ? notificationId : null,
      });
    };

    void import('expo-notifications').then(async (notifications) => {
      if (disposed) return;
      subscription = notifications.addNotificationResponseReceivedListener(openThread);
      const response = await notifications.getLastNotificationResponseAsync();
      if (!disposed && response) openThread(response);
      if (response) await notifications.clearLastNotificationResponseAsync();
    }).catch((error: unknown) => console.warn('Could not route chat notification', error));

    return () => {
      disposed = true;
      subscription?.remove();
    };
  }, []);

  useEffect(() => {
    if (!enabled || !pendingNotification) return;
    const notification = pendingNotification;
    setPendingNotification(null);
    if (notification.notificationId !== null) {
      void notificationRepository.markRead(notification.notificationId).catch(() => undefined);
    }
    router.push({ pathname: '/messages/[threadId]', params: { threadId: notification.threadId } });
  }, [enabled, pendingNotification, router]);

  // No events of its own: fires on (re)connect and when the app returns to the foreground.
  useRealtimeRefresh([], chatStore.resync, enabled);

  return null;
}
