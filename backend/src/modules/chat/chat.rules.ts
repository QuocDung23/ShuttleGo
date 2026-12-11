import type { AuthUser } from '@/common/auth.js';
import { ChatSender, UserRole } from '@/common/enums.js';
import { badRequest, forbidden } from '@/common/http-error.js';
import type { OpenThreadInput } from '@/modules/chat/chat.schema.js';

/**
 * Which side of the thread the user is on. Admins may read any thread
 * (moderation) but are not a side, so they get `null`; anyone else who is
 * neither the player nor the venue owner is refused.
 */
export function viewerSide(
  thread: { playerId: number },
  venue: { ownerId: number },
  user: AuthUser,
): ChatSender | null {
  if (thread.playerId === user.id) return ChatSender.PLAYER;
  if (venue.ownerId === user.id) return ChatSender.OWNER;
  if (user.role === UserRole.ADMIN) return null;
  throw forbidden('You are not part of this conversation');
}

/** Like `viewerSide`, but for actions that need a side (sending, marking read). */
export function participantSide(
  thread: { playerId: number },
  venue: { ownerId: number },
  user: AuthUser,
): ChatSender {
  const side = viewerSide(thread, venue, user);
  if (!side) throw forbidden('Admins can only read conversations');
  return side;
}

export type BookingContext = { venueId: number; playerId: number | null };

/**
 * Works out who the thread is with when `user` opens a chat about `venue`.
 * Database checks (venue approved, player exists, ...) are done by the caller.
 */
export function resolveOpenThread(
  input: Pick<OpenThreadInput, 'playerId'>,
  user: AuthUser,
  venue: { id: number; ownerId: number },
  booking: BookingContext | null,
): { side: ChatSender; playerId: number } {
  if (booking && booking.venueId !== venue.id) {
    throw badRequest('Booking does not belong to this venue');
  }

  if (venue.ownerId === user.id) {
    if (booking && booking.playerId === null && !input.playerId) {
      throw badRequest('Walk-in customers have no account to chat with');
    }
    if (input.playerId && booking?.playerId && input.playerId !== booking.playerId) {
      throw badRequest('playerId does not match the booking');
    }
    const playerId = input.playerId ?? booking?.playerId ?? null;
    if (!playerId) throw badRequest('playerId or bookingId is required');
    if (playerId === user.id) throw badRequest('You cannot chat with yourself');
    return { side: ChatSender.OWNER, playerId };
  }

  if (user.role !== UserRole.PLAYER) {
    throw forbidden('Only players and the venue owner can start a conversation');
  }
  if (input.playerId && input.playerId !== user.id) {
    throw forbidden('Players can only start conversations for themselves');
  }
  if (booking && booking.playerId !== user.id) {
    throw forbidden('You can only reference your own bookings');
  }
  return { side: ChatSender.PLAYER, playerId: user.id };
}

/** The side that did not send `sender`'s messages, i.e. who should read them. */
export const otherSide = (side: ChatSender) =>
  side === ChatSender.PLAYER ? ChatSender.OWNER : ChatSender.PLAYER;
