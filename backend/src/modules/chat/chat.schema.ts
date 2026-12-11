import { z } from 'zod';
import { idParam, pagination, queryId } from '@/common/validation.js';

export const CHAT_MESSAGE_MAX_LENGTH = 2000;

/**
 * Players send just { venueId } (optionally the booking they came from).
 * Owners also name the player, directly or through one of their bookings.
 */
export const openThreadSchema = z.object({
  venueId: idParam,
  playerId: idParam.nullable().optional(),
  bookingId: idParam.nullable().optional(),
});

export const queryThreadsSchema = z.object({
  ...pagination,
  venueId: queryId,
});

export const queryMessagesSchema = z.object({
  /** Return messages older than this message id (scroll back). */
  before: queryId,
  /** Return messages newer than this message id (catch up after reconnect). */
  after: queryId,
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export const sendMessageSchema = z.object({
  text: z.string().trim().min(1, 'Message is empty').max(CHAT_MESSAGE_MAX_LENGTH),
});

export const updateThreadSettingsSchema = z.object({
  muted: z.boolean(),
  hidden: z.boolean(),
});

export type OpenThreadInput = z.infer<typeof openThreadSchema>;
export type QueryThreadsInput = z.infer<typeof queryThreadsSchema>;
export type QueryMessagesInput = z.infer<typeof queryMessagesSchema>;
export type SendMessageInput = z.infer<typeof sendMessageSchema>;
export type UpdateThreadSettingsInput = z.infer<typeof updateThreadSettingsSchema>;
