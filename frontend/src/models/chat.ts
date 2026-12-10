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
};

/**
 * One conversation between a player and the owner of a venue.
 * There is at most one thread per (venue, player) pair.
 */
export type ChatThread = {
  id: string;
  venueId: number;
  venueName: string;
  playerId: number | null;
  playerName: string;
  playerPhone: string | null;
  venuePhone: string | null;
  /** Booking the conversation was started from, shown as a card on top of the thread. */
  booking: ChatBookingRef | null;
  messages: ChatMessage[];
  updatedAt: string;
};

export type ChatBookingRef = {
  id: number;
  code: string;
  label: string;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
};

export type OpenThreadInput = {
  venueId: number;
  venueName: string;
  venuePhone?: string | null;
  playerId: number | null;
  playerName: string;
  playerPhone?: string | null;
  booking?: ChatBookingRef | null;
};
