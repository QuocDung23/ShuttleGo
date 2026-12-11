import { apiRequest } from '@/data/api/client';
import type { ChatMessage, ChatThread, OpenThreadInput } from '@/models/chat';
import type { Paginated } from '@/models/venue';

/** /api/chat endpoints. Live updates arrive on the realtime socket (see chatStore). */
export const chatRepository = {
  /** Threads with at least one message, newest first. */
  listThreads(limit = 50) {
    return apiRequest<Paginated<ChatThread>>(`/chat/threads?page=1&limit=${limit}`);
  },

  getThread(threadId: string) {
    return apiRequest<ChatThread>(`/chat/threads/${encodeURIComponent(threadId)}`);
  },

  /** Finds or creates the thread for this venue/player pair. */
  openThread(input: OpenThreadInput) {
    return apiRequest<ChatThread>('/chat/threads', { method: 'POST', body: input });
  },

  unreadCount() {
    return apiRequest<{ unread: number }>('/chat/unread-count');
  },

  /** Oldest first. `before` pages back in history, `after` catches up. */
  listMessages(threadId: string, cursor: { before?: string; after?: string; limit?: number } = {}) {
    const params = new URLSearchParams({ limit: String(cursor.limit ?? 30) });
    if (cursor.before) params.set('before', cursor.before);
    if (cursor.after) params.set('after', cursor.after);
    return apiRequest<ChatMessage[]>(
      `/chat/threads/${encodeURIComponent(threadId)}/messages?${params.toString()}`,
    );
  },

  sendMessage(threadId: string, text: string) {
    return apiRequest<ChatMessage>(`/chat/threads/${encodeURIComponent(threadId)}/messages`, {
      method: 'POST',
      body: { text },
    });
  },

  markRead(threadId: string) {
    return apiRequest<{ updated: number; readAt: string }>(
      `/chat/threads/${encodeURIComponent(threadId)}/read`,
      { method: 'POST' },
    );
  },

  updateSettings(threadId: string, settings: { muted: boolean; hidden: boolean }) {
    return apiRequest<{ muted: boolean; hidden: boolean }>(
      `/chat/threads/${encodeURIComponent(threadId)}/settings`,
      { method: 'PATCH', body: settings },
    );
  },
};
