import { ApiError } from '@/data/api/client';
import { chatRepository } from '@/data/repositories/chatRepository';
import type {
  ChatMessage,
  ChatMessageCreatedEvent,
  ChatParticipantRole,
  ChatThread,
  ChatThreadReadEvent,
  OpenThreadInput,
} from '@/models/chat';

/**
 * Client-side chat state for the signed-in user, backed by /api/chat and kept
 * live by the realtime socket (see ChatSync). Screens read it through
 * useSyncExternalStore; every change replaces the state object.
 */

const PAGE_SIZE = 30;

export type ThreadMessages = {
  /** Oldest first. Includes messages this device is still sending. */
  items: ChatMessage[];
  loaded: boolean;
  loading: boolean;
  loadingOlder: boolean;
  hasMore: boolean;
  error: string | null;
};

export type ChatState = {
  userId: number | null;
  threads: Record<string, ChatThread>;
  listStatus: 'idle' | 'loading' | 'ready' | 'error';
  listError: string | null;
  /** Unread messages across all threads (tab badge). */
  unread: number;
  messages: Record<string, ThreadMessages>;
  /** Threads that do not exist or are not the user's. */
  missing: Record<string, true>;
};

const initialState = (userId: number | null): ChatState => ({
  userId,
  threads: {},
  listStatus: 'idle',
  listError: null,
  unread: 0,
  messages: {},
  missing: {},
});

let state = initialState(null);
const listeners = new Set<() => void>();

function setState(update: (current: ChatState) => ChatState) {
  const next = update(state);
  if (next === state) return;
  state = next;
  for (const listener of listeners) listener();
}

function patchThread(threadId: string, update: (thread: ChatThread) => ChatThread) {
  setState((s) => {
    const thread = s.threads[threadId];
    if (!thread) return s;
    const next = update(thread);
    return next === thread ? s : { ...s, threads: { ...s.threads, [threadId]: next } };
  });
}

function patchMessages(threadId: string, update: (entry: ThreadMessages) => ThreadMessages) {
  setState((s) => {
    const entry = s.messages[threadId] ?? emptyMessages();
    return { ...s, messages: { ...s.messages, [threadId]: update(entry) } };
  });
}

const emptyMessages = (): ThreadMessages => ({
  items: [],
  loaded: false,
  loading: false,
  loadingOlder: false,
  hasMore: false,
  error: null,
});

const isLocalId = (id: string) => id.startsWith('local-');
const byId = (a: ChatMessage, b: ChatMessage) => Number(a.id) - Number(b.id);

/** Merges server messages into the list: dedupes by id, keeps local pending ones last. */
function mergeMessages(current: ChatMessage[], incoming: ChatMessage[]) {
  const server = new Map<string, ChatMessage>();
  for (const message of current) if (!isLocalId(message.id)) server.set(message.id, message);
  for (const message of incoming) server.set(message.id, message);
  const pending = current.filter((message) => isLocalId(message.id));
  return [...[...server.values()].sort(byId), ...pending];
}

/** Which side of `thread` the signed-in user is on. */
export function viewerSide(thread: Pick<ChatThread, 'playerId'>, userId: number | null): ChatParticipantRole {
  return thread.playerId === userId ? 'player' : 'owner';
}

/** Vietnamese message for a failed chat request. */
export function chatErrorMessage(error: unknown) {
  if (error instanceof ApiError) {
    if (error.isNetworkError) return error.message;
    switch (error.message) {
      case 'Walk-in customers have no account to chat with':
        return 'Khách vãng lai không có tài khoản để nhắn tin. Bạn có thể gọi điện cho khách.';
      case 'You can only message players who booked this venue':
        return 'Bạn chỉ có thể nhắn cho người chơi đã đặt sân của mình.';
      case 'This venue is not accepting messages':
        return 'Sân này hiện chưa nhận tin nhắn.';
      case 'Message is empty':
        return 'Tin nhắn trống.';
    }
    if (error.status === 403) return 'Bạn không có quyền với cuộc trò chuyện này.';
    if (error.status === 404) return 'Không tìm thấy cuộc trò chuyện.';
  }
  return 'Đã có lỗi xảy ra. Vui lòng thử lại.';
}

let unreadTimer: ReturnType<typeof setTimeout> | undefined;

export const chatStore = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },

  getSnapshot() {
    return state;
  },

  /** Clears everything when the signed-in user changes (or signs out). */
  reset(userId: number | null) {
    if (state.userId === userId) return;
    clearTimeout(unreadTimer);
    setState(() => initialState(userId));
  },

  async refreshList() {
    const userId = state.userId;
    if (userId === null) return;
    setState((s) => ({ ...s, listStatus: s.listStatus === 'ready' ? 'ready' : 'loading' }));
    try {
      const [page, { unread }] = await Promise.all([
        chatRepository.listThreads(),
        chatRepository.unreadCount(),
      ]);
      if (state.userId !== userId) return;
      setState((s) => {
        const threads = { ...s.threads };
        for (const thread of page.data) threads[thread.id] = thread;
        return { ...s, threads, unread, listStatus: 'ready', listError: null };
      });
    } catch (error) {
      if (state.userId !== userId) return;
      setState((s) => ({
        ...s,
        listStatus: s.listStatus === 'ready' ? 'ready' : 'error',
        listError: chatErrorMessage(error),
      }));
    }
  },

  /** Re-reads the total unread count, coalescing bursts of events. */
  refreshUnread() {
    clearTimeout(unreadTimer);
    const userId = state.userId;
    if (userId === null) return;
    unreadTimer = setTimeout(() => {
      void chatRepository
        .unreadCount()
        .then(({ unread }) => {
          if (state.userId === userId) setState((s) => (s.unread === unread ? s : { ...s, unread }));
        })
        .catch(() => undefined);
    }, 300);
  },

  /** Loads a thread the store does not know yet (e.g. opened from a link). */
  async ensureThread(threadId: string) {
    if (state.threads[threadId] || state.missing[threadId] || state.userId === null) return;
    const userId = state.userId;
    try {
      const thread = await chatRepository.getThread(threadId);
      if (state.userId !== userId) return;
      setState((s) => ({ ...s, threads: { ...s.threads, [thread.id]: thread } }));
    } catch (error) {
      if (state.userId !== userId) return;
      if (error instanceof ApiError && (error.status === 403 || error.status === 404 || error.status === 400)) {
        setState((s) => ({ ...s, missing: { ...s.missing, [threadId]: true } }));
      } else {
        patchMessages(threadId, (entry) => ({ ...entry, error: chatErrorMessage(error) }));
      }
    }
  },

  async openThread(input: OpenThreadInput) {
    const thread = await chatRepository.openThread(input);
    setState((s) => {
      const missing = { ...s.missing };
      delete missing[thread.id];
      return { ...s, missing, threads: { ...s.threads, [thread.id]: thread } };
    });
    return thread;
  },

  async updateSettings(threadId: string, settings: { muted: boolean; hidden: boolean }) {
    const result = await chatRepository.updateSettings(threadId, settings);
    setState((s) => {
      const threads = { ...s.threads };
      if (result.hidden) delete threads[threadId];
      else if (threads[threadId]) threads[threadId] = { ...threads[threadId], muted: result.muted };
      return { ...s, threads };
    });
    return result;
  },

  /** Latest page of messages; merges into what is already loaded. */
  async loadLatest(threadId: string) {
    const entry = state.messages[threadId];
    if (entry?.loading || state.missing[threadId]) return;
    const userId = state.userId;
    patchMessages(threadId, (e) => ({ ...e, loading: true, error: null }));
    try {
      const items = await chatRepository.listMessages(threadId, { limit: PAGE_SIZE });
      if (state.userId !== userId) return;
      patchMessages(threadId, (e) => ({
        ...e,
        items: mergeMessages(e.items, items),
        loaded: true,
        loading: false,
        hasMore: e.loaded ? e.hasMore : items.length === PAGE_SIZE,
      }));
    } catch (error) {
      if (state.userId !== userId) return;
      patchMessages(threadId, (e) => ({ ...e, loading: false, error: chatErrorMessage(error) }));
    }
  },

  /** Next page back in history (the list's top). */
  async loadOlder(threadId: string) {
    const entry = state.messages[threadId];
    if (!entry?.loaded || !entry.hasMore || entry.loadingOlder) return;
    const oldest = entry.items.find((message) => !isLocalId(message.id));
    if (!oldest) return;
    const userId = state.userId;
    patchMessages(threadId, (e) => ({ ...e, loadingOlder: true }));
    try {
      const items = await chatRepository.listMessages(threadId, { before: oldest.id, limit: PAGE_SIZE });
      if (state.userId !== userId) return;
      patchMessages(threadId, (e) => ({
        ...e,
        items: mergeMessages(e.items, items),
        loadingOlder: false,
        hasMore: items.length === PAGE_SIZE,
      }));
    } catch {
      if (state.userId !== userId) return;
      patchMessages(threadId, (e) => ({ ...e, loadingOlder: false }));
    }
  },

  /** After a reconnect: fetch whatever arrived while the socket was down. */
  async catchUp(threadId: string) {
    const entry = state.messages[threadId];
    if (!entry?.loaded) return;
    const newest = [...entry.items].reverse().find((message) => !isLocalId(message.id));
    if (!newest) return void chatStore.loadLatest(threadId);
    const userId = state.userId;
    try {
      let after = newest.id;
      for (;;) {
        const items = await chatRepository.listMessages(threadId, { after, limit: 100 });
        if (state.userId !== userId) return;
        if (items.length) patchMessages(threadId, (e) => ({ ...e, items: mergeMessages(e.items, items) }));
        if (items.length < 100) break;
        after = items[items.length - 1].id;
      }
    } catch {
      // Next reconnect or screen visit tries again.
    }
  },

  /** Reloads the thread list and catches up on every thread with loaded messages. */
  resync() {
    void chatStore.refreshList();
    for (const threadId of Object.keys(state.messages)) void chatStore.catchUp(threadId);
  },

  /** Shows the message right away, then replaces it with the server's copy. */
  send(threadId: string, text: string) {
    const body = text.trim();
    const thread = state.threads[threadId];
    if (!body || !thread) return;
    const localId = `local-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    const local: ChatMessage = {
      id: localId,
      threadId,
      sender: viewerSide(thread, state.userId),
      text: body,
      createdAt: new Date().toISOString(),
      readAt: null,
      status: 'sending',
    };
    patchMessages(threadId, (e) => ({ ...e, items: [...e.items, local] }));
    void deliver(threadId, localId, body);
  },

  retry(threadId: string, localId: string) {
    const message = state.messages[threadId]?.items.find((m) => m.id === localId);
    if (!message || message.status !== 'failed') return;
    patchMessages(threadId, (e) => ({
      ...e,
      items: e.items.map((m) => (m.id === localId ? { ...m, status: 'sending' } : m)),
    }));
    void deliver(threadId, localId, message.text);
  },

  discard(threadId: string, localId: string) {
    patchMessages(threadId, (e) => ({ ...e, items: e.items.filter((m) => m.id !== localId) }));
  },

  /** Marks the other side's messages read (optimistically) if there are any. */
  markRead(threadId: string) {
    const thread = state.threads[threadId];
    if (!thread) return;
    const side = viewerSide(thread, state.userId);
    const items = state.messages[threadId]?.items ?? [];
    const hasUnreadLoaded = items.some((m) => m.sender !== side && !m.readAt);
    if (thread.unreadCount === 0 && !hasUnreadLoaded) return;

    const readAt = new Date().toISOString();
    setState((s) => ({
      ...s,
      unread: Math.max(0, s.unread - thread.unreadCount),
      threads: { ...s.threads, [threadId]: { ...thread, unreadCount: 0 } },
    }));
    markOthersRead(threadId, side, readAt);
    void chatRepository
      .markRead(threadId)
      .catch(() => undefined)
      .finally(() => chatStore.refreshUnread());
  },

  /** Socket: a message was sent in one of the user's threads (by anyone, any device). */
  applyMessageCreated(event: ChatMessageCreatedEvent) {
    const { threadId, message } = event;
    if (state.userId === null) return;
    const side: ChatParticipantRole = event.playerId === state.userId ? 'player' : 'owner';
    const fromOther = message.sender !== side;

    if (state.messages[threadId]?.loaded) {
      patchMessages(threadId, (e) => ({ ...e, items: mergeMessages(e.items, [message]) }));
    }

    const thread = state.threads[threadId];
    if (!thread) {
      // A conversation we have not loaded yet (e.g. a player's first message).
      void chatStore.refreshList();
      return;
    }
    const isNewer = !thread.lastMessage || Number(message.id) > Number(thread.lastMessage.id);
    if (!isNewer) return;
    setState((s) => ({
      ...s,
      unread: fromOther ? s.unread + 1 : s.unread,
      threads: {
        ...s.threads,
        [threadId]: {
          ...thread,
          lastMessage: message,
          updatedAt: message.createdAt,
          unreadCount: fromOther ? thread.unreadCount + 1 : thread.unreadCount,
        },
      },
    }));
  },

  /** Socket: one side opened the thread. */
  applyThreadRead(event: ChatThreadReadEvent) {
    if (state.userId === null) return;
    const side: ChatParticipantRole = event.playerId === state.userId ? 'player' : 'owner';
    if (event.reader === side) {
      // Read on this or another of the user's devices.
      patchThread(event.threadId, (thread) =>
        thread.unreadCount === 0 ? thread : { ...thread, unreadCount: 0 },
      );
      markOthersRead(event.threadId, side, event.readAt);
      chatStore.refreshUnread();
    } else {
      // The other side read the user's messages.
      const readAt = event.readAt;
      const readUpTo = Date.parse(readAt);
      const stamp = (m: ChatMessage) =>
        m.sender === side && !m.readAt && !isLocalId(m.id) && Date.parse(m.createdAt) <= readUpTo
          ? { ...m, readAt }
          : m;
      if (state.messages[event.threadId]) {
        patchMessages(event.threadId, (e) => ({ ...e, items: e.items.map(stamp) }));
      }
      patchThread(event.threadId, (thread) => {
        if (!thread.lastMessage) return thread;
        const lastMessage = stamp(thread.lastMessage);
        return lastMessage === thread.lastMessage ? thread : { ...thread, lastMessage };
      });
    }
  },
};

function markOthersRead(threadId: string, side: ChatParticipantRole, readAt: string) {
  if (!state.messages[threadId]) return;
  patchMessages(threadId, (e) => {
    if (!e.items.some((m) => m.sender !== side && !m.readAt)) return e;
    return { ...e, items: e.items.map((m) => (m.sender !== side && !m.readAt ? { ...m, readAt } : m)) };
  });
}

async function deliver(threadId: string, localId: string, text: string) {
  const userId = state.userId;
  try {
    const saved = await chatRepository.sendMessage(threadId, text);
    if (state.userId !== userId) return;
    // The socket echo may have added the server copy already: mergeMessages dedupes.
    patchMessages(threadId, (e) => ({
      ...e,
      items: mergeMessages(
        e.items.filter((m) => m.id !== localId),
        [saved],
      ),
    }));
    patchThread(threadId, (thread) =>
      thread.lastMessage && Number(thread.lastMessage.id) >= Number(saved.id)
        ? thread
        : { ...thread, lastMessage: saved, updatedAt: saved.createdAt },
    );
  } catch {
    if (state.userId !== userId) return;
    patchMessages(threadId, (e) => ({
      ...e,
      items: e.items.map((m) => (m.id === localId ? { ...m, status: 'failed' } : m)),
    }));
  }
}
