import type {
  ChatMessage,
  ChatParticipantRole,
  ChatThread,
  OpenThreadInput,
} from '@/models/chat';

/**
 * Chat data source.
 *
 * The backend does not expose a chat API yet, so conversations live in memory
 * for the current app session. Screens only talk to this module through
 * `chatRepository` + `subscribe`, so it can be swapped for an API/socket
 * implementation without touching the UI. Expected backend contract:
 *
 *   GET    /chat/threads                      -> ChatThread[] (without messages)
 *   POST   /chat/threads { venueId, playerId?, bookingId? } -> ChatThread
 *   GET    /chat/threads/:id/messages         -> ChatMessage[]
 *   POST   /chat/threads/:id/messages { text } -> ChatMessage
 *   POST   /chat/threads/:id/read
 *   socket: 'chat.message_created', 'chat.thread_read'
 */

type Listener = () => void;

let threads: ChatThread[] = [];
const listeners = new Set<Listener>();

function emit() {
  for (const listener of listeners) listener();
}

function newId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function chatThreadId(venueId: number, player: { playerId: number | null; playerPhone?: string | null; playerName: string }) {
  const playerKey = player.playerId !== null
    ? `p${player.playerId}`
    : `c${(player.playerPhone ?? player.playerName).replace(/\W+/g, '')}`;
  return `v${venueId}-${playerKey}`;
}

function update(id: string, fn: (thread: ChatThread) => ChatThread) {
  let changed = false;
  threads = threads.map((thread) => {
    if (thread.id !== id) return thread;
    const next = fn(thread);
    if (next !== thread) changed = true;
    return next;
  });
  if (changed) emit();
}

export const chatRepository = {
  subscribe(listener: Listener) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },

  /** Stable snapshot for useSyncExternalStore; replaced on every change. */
  getSnapshot() {
    return threads;
  },

  /** Returns the existing thread for this venue/player pair, creating it if needed. */
  openThread(input: OpenThreadInput): string {
    const id = chatThreadId(input.venueId, input);
    const existing = threads.find((thread) => thread.id === id);
    if (existing) {
      const booking = input.booking ?? existing.booking;
      if (
        booking !== existing.booking ||
        existing.venueName !== input.venueName ||
        (input.venuePhone && input.venuePhone !== existing.venuePhone)
      ) {
        update(id, (thread) => ({
          ...thread,
          booking,
          venueName: input.venueName,
          venuePhone: input.venuePhone ?? thread.venuePhone,
        }));
      }
      return id;
    }

    threads = [
      {
        id,
        venueId: input.venueId,
        venueName: input.venueName,
        venuePhone: input.venuePhone ?? null,
        playerId: input.playerId,
        playerName: input.playerName,
        playerPhone: input.playerPhone ?? null,
        booking: input.booking ?? null,
        messages: [],
        updatedAt: new Date().toISOString(),
      },
      ...threads,
    ];
    emit();
    return id;
  },

  sendMessage(threadId: string, sender: ChatParticipantRole, text: string) {
    const body = text.trim();
    if (!body) return;
    const now = new Date().toISOString();
    const message: ChatMessage = {
      id: newId(),
      threadId,
      sender,
      text: body,
      createdAt: now,
      readAt: null,
    };
    update(threadId, (thread) => ({
      ...thread,
      messages: [...thread.messages, message],
      updatedAt: now,
    }));
  },

  /** Marks every message the other side sent as read by `reader`. */
  markRead(threadId: string, reader: ChatParticipantRole) {
    const now = new Date().toISOString();
    update(threadId, (thread) => {
      if (!thread.messages.some((m) => m.sender !== reader && !m.readAt)) return thread;
      return {
        ...thread,
        messages: thread.messages.map((m) =>
          m.sender !== reader && !m.readAt ? { ...m, readAt: now } : m,
        ),
      };
    });
  },
};
