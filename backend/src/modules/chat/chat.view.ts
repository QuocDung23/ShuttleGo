import type { BookingStatus, ChatSender } from '@/common/enums.js';
import type { ChatMessage } from '@/modules/chat/chat-message.entity.js';
import type { ChatThread } from '@/modules/chat/chat-thread.entity.js';

/**
 * Response shapes for the mobile client (see frontend/src/models/chat.ts).
 * Thread and message ids are sent as strings, as the client keys them.
 */
export type ChatMessageDto = {
  id: string;
  threadId: string;
  sender: ChatSender;
  text: string;
  createdAt: string;
  readAt: string | null;
};

export type ChatBookingRefDto = {
  id: number;
  code: string;
  label: string;
  status: BookingStatus;
};

export type ChatThreadDto = {
  id: string;
  venueId: number;
  venueName: string;
  venuePhone: string | null;
  venueCoverImageUrl: string | null;
  playerId: number;
  playerName: string;
  playerPhone: string | null;
  playerAvatarUrl: string | null;
  booking: ChatBookingRefDto | null;
  lastMessage: ChatMessageDto | null;
  /** Messages from the other side the viewer has not read (0 for admins). */
  unreadCount: number;
  muted: boolean;
  /** Time of the last message, or of creation for a thread without messages. */
  updatedAt: string;
  createdAt: string;
};

const iso = (value: Date | string) => (value instanceof Date ? value : new Date(value)).toISOString();
const hhmm = (time: string) => time.slice(0, 5);
const ddmmyyyy = (date: string) => date.split('-').reverse().join('/');

export function toMessageDto(message: ChatMessage): ChatMessageDto {
  return {
    id: String(message.id),
    threadId: String(message.threadId),
    sender: message.sender,
    text: message.body,
    createdAt: iso(message.createdAt),
    readAt: message.readAt ? iso(message.readAt) : null,
  };
}

/** e.g. "18:00–20:00 · 07/01/2030 · Sân 2" */
export function bookingLabel(booking: {
  bookingDate: string;
  startTime: string;
  endTime: string;
  court?: { name: string } | null;
}) {
  const parts = [`${hhmm(booking.startTime)}–${hhmm(booking.endTime)}`, ddmmyyyy(booking.bookingDate)];
  if (booking.court?.name) parts.push(booking.court.name);
  return parts.join(' · ');
}

/** Expects `venue`, `player` and `booking.court` to be loaded. */
export function toThreadDto(
  thread: ChatThread,
  extras: { lastMessage?: ChatMessage | null; unreadCount?: number; muted?: boolean } = {},
): ChatThreadDto {
  const { venue, player, booking } = thread;
  return {
    id: String(thread.id),
    venueId: thread.venueId,
    venueName: venue?.name ?? '',
    venuePhone: venue?.phone ?? null,
    venueCoverImageUrl: venue?.coverImageUrl ?? null,
    playerId: thread.playerId,
    playerName: player?.fullName ?? '',
    playerPhone: player?.phone ?? null,
    playerAvatarUrl: player?.avatarUrl ?? null,
    booking: booking
      ? { id: booking.id, code: booking.code, label: bookingLabel(booking), status: booking.status }
      : null,
    lastMessage: extras.lastMessage ? toMessageDto(extras.lastMessage) : null,
    unreadCount: extras.unreadCount ?? 0,
    muted: extras.muted ?? false,
    updatedAt: iso(thread.lastMessageAt ?? thread.createdAt),
    createdAt: iso(thread.createdAt),
  };
}
