import { useRouter } from 'expo-router';
import { useCallback } from 'react';

import { chatRepository } from '@/data/repositories/chatRepository';
import { bookingTimeLabel } from '@/features/booking/bookingView';
import type { ApiBooking } from '@/models/booking';
import type { ChatBookingRef, OpenThreadInput } from '@/models/chat';

/** Finds or creates the thread and navigates to it. */
export function useOpenChat() {
  const router = useRouter();
  return useCallback(
    (input: OpenThreadInput) => {
      const threadId = chatRepository.openThread(input);
      router.push({ pathname: '/messages/[threadId]', params: { threadId } });
    },
    [router],
  );
}

export function chatBookingRef(booking: ApiBooking): ChatBookingRef {
  return {
    id: booking.id,
    code: booking.code,
    label: `${bookingTimeLabel(booking)}${booking.court?.name ? ` · ${booking.court.name}` : ''}`,
    status: booking.status,
  };
}
