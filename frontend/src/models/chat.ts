/** Which side of a conversation a message came from. */
export type ChatParticipantRole = 'player' | 'owner';

export type ChatMessage = {
  id: string;
  threadId: string;
  sender: ChatParticipantRole;
  text: string;
  createdAt: string;
  /** Set when the other side has opened the thread after this message arrived. */
  readAt: string | null;
  /** Client only: a message this device is still sending, or failed to send. */
  status?: 'sending' | 'failed';
};

export type ChatBookingRef = {
  id: number;
  code: string;
  label: string;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
};

/**
 * One conversation between a player and the owner of a venue, as the API
 * returns it (GET /chat/threads). There is at most one per (venue, player).
 */
export type ChatThread = {
  id: string;
  venueId: number;
  venueName: string;
  venuePhone: string | null;
  venueCoverImageUrl: string | null;
  playerId: number;
  playerName: string;
  playerPhone: string | null;
  playerAvatarUrl: string | null;
  /** Booking the conversation was started from, shown as a card on top of the thread. */
  booking: ChatBookingRef | null;
  lastMessage: ChatMessage | null;
  /** Messages from the other side the viewer has not read. */
  unreadCount: number;
  /** Whether this participant muted push notifications for the thread. */
  muted: boolean;
  /** Time of the last message (creation time while the thread is empty). */
  updatedAt: string;
  createdAt: string;
};

/**
 * Players send just the venue (and the booking they came from). Owners also
 * name the player, directly or through the booking.
 */
export type OpenThreadInput = {
  venueId: number;
  playerId?: number | null;
  bookingId?: number | null;
};

/** Realtime payloads (socket /realtime). */
export type ChatMessageCreatedEvent = {
  threadId: string;
  venueId: number;
  playerId: number;
  message: ChatMessage;
};

export type ChatThreadReadEvent = {
  threadId: string;
  venueId: number;
  playerId: number;
  reader: ChatParticipantRole;
  readAt: string;
};
