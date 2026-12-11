import { useRouter } from 'expo-router';
import { useCallback, useRef } from 'react';
import { Alert } from 'react-native';

import { chatErrorMessage, chatStore } from '@/features/chat/chatStore';
import type { OpenThreadInput } from '@/models/chat';

/**
 * Finds or creates the thread on the server, then navigates to it.
 * Players pass the venue (and booking); owners also pass the player or a booking.
 */
export function useOpenChat() {
  const router = useRouter();
  const opening = useRef(false);

  return useCallback(
    (input: OpenThreadInput) => {
      if (opening.current) return;
      opening.current = true;
      void chatStore
        .openThread(input)
        .then((thread) => {
          router.push({ pathname: '/messages/[threadId]', params: { threadId: thread.id } });
        })
        .catch((error: unknown) => {
          Alert.alert('Không thể mở cuộc trò chuyện', chatErrorMessage(error));
        })
        .finally(() => {
          opening.current = false;
        });
    },
    [router],
  );
}
