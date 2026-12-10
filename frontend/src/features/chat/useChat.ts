import { useMemo, useSyncExternalStore } from 'react';

import { chatRepository } from '@/data/repositories/chatRepository';
import { useAuth } from '@/features/auth/AuthContext';
import { useOwnerVenueAccess } from '@/features/venue/useOwnerVenueAccess';
import type { ChatParticipantRole, ChatThread } from '@/models/chat';
import { toDateKey } from '@/shared/format';

export const CHAT_QUICK_REPLIES: Record<ChatParticipantRole, string[]> = {
  player: ['Sân còn trống tối nay không?', 'Có cho thuê vợt không?', 'Có chỗ gửi xe không?'],
  owner: [
    'Sân còn trống, bạn đặt trong app nhé.',
    'Mình đã duyệt đơn của bạn.',
    'Bạn đến sớm 10 phút để nhận sân nhé.',
  ],
};

function useAllThreads() {
  return useSyncExternalStore(
    chatRepository.subscribe,
    chatRepository.getSnapshot,
    chatRepository.getSnapshot,
  );
}

/** Who is looking at the chat and which threads belong to them. */
export function useChatViewer() {
  const { user } = useAuth();
  const isOwner = user?.role === 'owner';
  const { venues } = useOwnerVenueAccess({ enabled: isOwner });
  const role: ChatParticipantRole | null =
    user?.role === 'owner' ? 'owner' : user?.role === 'player' ? 'player' : null;
  const venueIds = useMemo(() => venues.map((venue) => venue.id), [venues]);

  const belongsToViewer = useMemo(() => {
    return (thread: ChatThread) => {
      if (!user || !role) return false;
      if (role === 'owner') return venueIds.includes(thread.venueId);
      return thread.playerId === user.id;
    };
  }, [role, user, venueIds]);

  return { user, role, belongsToViewer };
}

export function unreadCount(thread: ChatThread, role: ChatParticipantRole) {
  return thread.messages.reduce(
    (count, message) => (message.sender !== role && !message.readAt ? count + 1 : count),
    0,
  );
}

/** Threads with at least one message, newest first. */
export function useChatThreads() {
  const all = useAllThreads();
  const { role, belongsToViewer } = useChatViewer();

  return useMemo(() => {
    const threads = all
      .filter((thread) => thread.messages.length > 0 && belongsToViewer(thread))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    const unread = role ? threads.reduce((sum, t) => sum + unreadCount(t, role), 0) : 0;
    return { threads, unread, role };
  }, [all, belongsToViewer, role]);
}

export function useChatUnreadCount() {
  return useChatThreads().unread;
}

export function useChatThread(threadId: string | undefined) {
  const all = useAllThreads();
  const { role, belongsToViewer } = useChatViewer();
  const thread = all.find((item) => item.id === threadId) ?? null;
  return { thread: thread && belongsToViewer(thread) ? thread : null, exists: !!thread, role };
}

/** Initials from a person or venue name, e.g. "Sân cầu lông Kỳ Hòa" -> "KH". */
export function chatInitials(name: string) {
  const words = name
    .replace(/^(Sân cầu lông|Sân|Nhà thi đấu|CLB cầu lông|CLB)\s+/i, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return '?';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[words.length - 2][0] + words[words.length - 1][0]).toUpperCase();
}

function dayKey(iso: string) {
  return toDateKey(new Date(iso));
}

export function chatDayLabel(iso: string) {
  const date = new Date(iso);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (dayKey(iso) === toDateKey(today)) return 'Hôm nay';
  if (dayKey(iso) === toDateKey(yesterday)) return 'Hôm qua';
  return `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}/${date.getFullYear()}`;
}

export function chatClock(iso: string) {
  const date = new Date(iso);
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

/** Time shown in the thread list: clock for today, otherwise the day label. */
export function chatListTime(iso: string) {
  const label = chatDayLabel(iso);
  return label === 'Hôm nay' ? chatClock(iso) : label;
}

export function isSameChatDay(a: string, b: string) {
  return dayKey(a) === dayKey(b);
}
