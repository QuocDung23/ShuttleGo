import { useEffect, useMemo, useSyncExternalStore } from 'react';

import { useAuth } from '@/features/auth/AuthContext';
import { chatStore, viewerSide } from '@/features/chat/chatStore';
import type { ChatParticipantRole } from '@/models/chat';
import { toDateKey } from '@/shared/format';

export const CHAT_QUICK_REPLIES: Record<ChatParticipantRole, string[]> = {
  player: ['Sân còn trống tối nay không?', 'Có cho thuê vợt không?', 'Có chỗ gửi xe không?'],
  owner: [
    'Sân còn trống, bạn đặt trong app nhé.',
    'Mình đã duyệt đơn của bạn.',
    'Bạn đến sớm 10 phút để nhận sân nhé.',
  ],
};

function useChatState() {
  return useSyncExternalStore(chatStore.subscribe, chatStore.getSnapshot, chatStore.getSnapshot);
}

/** Who is looking at the chat: their role decides the tab bar and empty-state copy. */
export function useChatViewer() {
  const { user } = useAuth();
  const role: ChatParticipantRole | null =
    user?.role === 'owner' ? 'owner' : user?.role === 'player' ? 'player' : null;
  return { user, role };
}

/** The user's threads with at least one message, newest first. */
export function useChatThreads() {
  const state = useChatState();
  const { role } = useChatViewer();

  const threads = useMemo(
    () =>
      Object.values(state.threads)
        .filter((thread) => thread.lastMessage !== null)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    [state.threads],
  );

  return {
    threads,
    unread: state.unread,
    role,
    userId: state.userId,
    loading: state.listStatus === 'idle' || state.listStatus === 'loading',
    error: state.listStatus === 'error' ? state.listError : null,
    refresh: chatStore.refreshList,
  };
}

export function useChatUnreadCount() {
  return useChatState().unread;
}

/** One thread and its messages; loads both on first use. */
export function useChatThread(threadId: string | undefined) {
  const state = useChatState();
  const id = threadId ?? '';
  const thread = state.threads[id] ?? null;
  const missing = !id || !!state.missing[id];
  const messages = state.messages[id];
  const signedIn = state.userId !== null;

  useEffect(() => {
    if (!id || !signedIn) return;
    void chatStore.ensureThread(id);
    void chatStore.loadLatest(id);
  }, [id, signedIn]);

  return {
    thread,
    missing,
    messages: messages?.items ?? [],
    loaded: !!messages?.loaded,
    loadingOlder: !!messages?.loadingOlder,
    hasMore: !!messages?.hasMore,
    error: messages?.error ?? null,
    side: thread ? viewerSide(thread, state.userId) : null,
  };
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
