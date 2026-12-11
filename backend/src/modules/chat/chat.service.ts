import { In, IsNull, type SelectQueryBuilder } from 'typeorm';
import type { AuthUser } from '@/common/auth.js';
import { ChatSender, NotificationType, UserRole, VenueStatus } from '@/common/enums.js';
import { forbidden, notFound } from '@/common/http-error.js';
import { paginate } from '@/common/validation.js';
import { AppDataSource } from '@/database/data-source.js';
import { Booking } from '@/modules/bookings/booking.entity.js';
import { ChatMessage } from '@/modules/chat/chat-message.entity.js';
import { ChatThread } from '@/modules/chat/chat-thread.entity.js';
import { ChatThreadSetting } from '@/modules/chat/chat-thread-setting.entity.js';
import { persistForUser, publishCreated } from '@/modules/notifications/notifications.service.js';
import {
  otherSide,
  participantSide,
  resolveOpenThread,
  viewerSide,
  type BookingContext,
} from '@/modules/chat/chat.rules.js';
import type {
  OpenThreadInput,
  QueryMessagesInput,
  QueryThreadsInput,
  SendMessageInput,
} from '@/modules/chat/chat.schema.js';
import { toMessageDto, toThreadDto } from '@/modules/chat/chat.view.js';
import { User } from '@/modules/users/user.entity.js';
import { Venue } from '@/modules/venues/venue.entity.js';
import { realtime } from '@/realtime/realtime.js';

const threadRepo = () => AppDataSource.getRepository(ChatThread);
const messageRepo = () => AppDataSource.getRepository(ChatMessage);
const settingsRepo = () => AppDataSource.getRepository(ChatThreadSetting);

const THREAD_RELATIONS = { venue: true, player: true, booking: { court: true } } as const;

/**
 * Messages in threads the user takes part in, sent by the other side and not
 * read yet. Expects the message aliased `m`, its thread `t` and venue `v`.
 */
function whereUnreadFor<T extends object>(qb: SelectQueryBuilder<T>, userId: number) {
  return qb
    .andWhere('m.read_at IS NULL')
    .andWhere(
      `((t.player_id = :chatUserId AND m.sender = :ownerSide) OR (v.owner_id = :chatUserId AND m.sender = :playerSide))`,
      { chatUserId: userId, ownerSide: ChatSender.OWNER, playerSide: ChatSender.PLAYER },
    );
}

/** Last message and unread count of each thread, keyed by thread id. */
async function threadExtras(threadIds: number[], user: AuthUser) {
  const lastMessages = new Map<number, ChatMessage>();
  const unread = new Map<number, number>();
  const muted = new Map<number, boolean>();
  if (threadIds.length === 0) return { lastMessages, unread, muted };

  const latest = await messageRepo()
    .createQueryBuilder('m')
    .where(
      'm.id IN (SELECT MAX(lm.id) FROM chat_messages lm WHERE lm.thread_id IN (:...threadIds) GROUP BY lm.thread_id)',
      { threadIds },
    )
    .getMany();
  for (const message of latest) lastMessages.set(message.threadId, message);

  const counts = await whereUnreadFor(
    messageRepo()
      .createQueryBuilder('m')
      .select('m.thread_id', 'threadId')
      .addSelect('COUNT(*)::int', 'count')
      .innerJoin('m.thread', 't')
      .innerJoin('t.venue', 'v')
      .where('m.thread_id IN (:...threadIds)', { threadIds }),
    user.id,
  )
    .groupBy('m.thread_id')
    .getRawMany<{ threadId: number | string; count: number }>();
  for (const row of counts) unread.set(Number(row.threadId), Number(row.count));

  const settings = await settingsRepo().findBy({ threadId: In(threadIds), userId: user.id });
  for (const setting of settings) muted.set(setting.threadId, setting.muted);

  return { lastMessages, unread, muted };
}

/** Loads a thread with its venue (404 if missing) and the user's side of it. */
async function loadThread(id: number, user: AuthUser) {
  const thread = await threadRepo().findOne({ where: { id }, relations: THREAD_RELATIONS });
  if (!thread) throw notFound(`Chat thread #${id} not found`);
  return { thread, venue: thread.venue!, side: viewerSide(thread, thread.venue!, user) };
}

async function threadDto(thread: ChatThread, user: AuthUser) {
  const { lastMessages, unread, muted } = await threadExtras([thread.id], user);
  return toThreadDto(thread, {
    lastMessage: lastMessages.get(thread.id) ?? null,
    unreadCount: unread.get(thread.id) ?? 0,
    muted: muted.get(thread.id) ?? false,
  });
}

/** Threads with at least one message the user takes part in (admins: all), newest first. */
export async function findThreads({ page, limit, venueId }: QueryThreadsInput, user: AuthUser) {
  const qb = threadRepo()
    .createQueryBuilder('t')
    .innerJoinAndSelect('t.venue', 'v')
    .innerJoinAndSelect('t.player', 'p')
    .leftJoinAndSelect('t.booking', 'b')
    .leftJoinAndSelect('b.court', 'c')
    .where('t.last_message_at IS NOT NULL');
  if (user.role !== UserRole.ADMIN) {
    qb.andWhere('(t.player_id = :userId OR v.owner_id = :userId)', { userId: user.id });
    qb.andWhere(`NOT EXISTS (
      SELECT 1 FROM chat_thread_settings s
      WHERE s.thread_id = t.id AND s.user_id = :chatUserId AND s.hidden_at IS NOT NULL
    )`, { chatUserId: user.id });
  }
  if (venueId) qb.andWhere('t.venue_id = :venueId', { venueId });

  // Every join is to-one, so plain OFFSET/LIMIT pages correctly.
  const [threads, total] = await qb
    .orderBy('t.lastMessageAt', 'DESC')
    .addOrderBy('t.id', 'DESC')
    .offset((page - 1) * limit)
    .limit(limit)
    .getManyAndCount();

  const { lastMessages, unread, muted } = await threadExtras(threads.map((t) => t.id), user);
  const data = threads.map((thread) =>
    toThreadDto(thread, {
      lastMessage: lastMessages.get(thread.id) ?? null,
      unreadCount: unread.get(thread.id) ?? 0,
      muted: muted.get(thread.id) ?? false,
    }),
  );
  return paginate([data, total], { page, limit });
}

/** Total unread messages across the user's threads (for the tab badge). */
export async function unreadCount(user: AuthUser) {
  const unread = await whereUnreadFor(
    messageRepo().createQueryBuilder('m').innerJoin('m.thread', 't').innerJoin('t.venue', 'v'),
    user.id,
  ).getCount();
  return { unread };
}

export async function findThread(id: number, user: AuthUser) {
  const { thread } = await loadThread(id, user);
  return threadDto(thread, user);
}

/**
 * Returns the thread between the venue and the player, creating it if needed.
 * Opening again with a booking moves the thread's booking card to it.
 */
export async function openThread(input: OpenThreadInput, user: AuthUser) {
  const venue = await AppDataSource.getRepository(Venue).findOneBy({ id: input.venueId });
  if (!venue) throw notFound(`Venue #${input.venueId} not found`);

  let booking: BookingContext | null = null;
  if (input.bookingId) {
    const found = await AppDataSource.getRepository(Booking).findOne({
      where: { id: input.bookingId },
      relations: { court: true },
    });
    if (!found) throw notFound(`Booking #${input.bookingId} not found`);
    booking = { venueId: found.court!.venueId, playerId: found.playerId };
  }

  const { side, playerId } = resolveOpenThread(input, user, venue, booking);
  const existing = await threadRepo().findOneBy({ venueId: venue.id, playerId });

  if (!existing) {
    if (side === ChatSender.PLAYER && venue.status !== VenueStatus.APPROVED) {
      throw forbidden('This venue is not accepting messages');
    }
    if (side === ChatSender.OWNER) {
      const player = await AppDataSource.getRepository(User).findOneBy({ id: playerId });
      if (!player) throw notFound(`User #${playerId} not found`);
      // Owners can only reach players who have booked their venue.
      const hasBooked = await AppDataSource.getRepository(Booking).exists({
        where: { playerId, court: { venueId: venue.id } },
      });
      if (!hasBooked) throw forbidden('You can only message players who booked this venue');
    }
    // Two concurrent opens race on the unique (venue, player) key: the loser is ignored.
    await threadRepo()
      .createQueryBuilder()
      .insert()
      .into(ChatThread)
      .values({ venueId: venue.id, playerId, bookingId: input.bookingId ?? null })
      .orIgnore()
      .execute();
  } else if (input.bookingId && existing.bookingId !== input.bookingId) {
    await threadRepo().update(existing.id, { bookingId: input.bookingId });
  }

  const thread = await threadRepo().findOne({
    where: { venueId: venue.id, playerId },
    relations: THREAD_RELATIONS,
  });
  await settingsRepo().update({ threadId: thread!.id, userId: user.id }, { hiddenAt: null });
  return threadDto(thread!, user);
}

/** Messages in chronological order. Without a cursor: the latest `limit` messages. */
export async function findMessages(threadId: number, query: QueryMessagesInput, user: AuthUser) {
  await loadThread(threadId, user);
  const qb = messageRepo().createQueryBuilder('m').where('m.thread_id = :threadId', { threadId });
  if (query.before) qb.andWhere('m.id < :before', { before: query.before });
  if (query.after) qb.andWhere('m.id > :after', { after: query.after });

  // Catching up reads forward from `after`; otherwise read back from the newest.
  const forward = query.after !== undefined && query.before === undefined;
  const messages = await qb
    .orderBy('m.id', forward ? 'ASC' : 'DESC')
    .limit(query.limit)
    .getMany();
  if (!forward) messages.reverse();
  return messages.map(toMessageDto);
}

export async function sendMessage(threadId: number, { text }: SendMessageInput, user: AuthUser) {
  const { thread, venue } = await loadThread(threadId, user);
  const sender = participantSide(thread, venue, user);
  const recipientId = sender === ChatSender.PLAYER ? venue.ownerId : thread.playerId;
  const senderName = sender === ChatSender.PLAYER
    ? thread.player?.fullName ?? 'Người chơi'
    : venue.name;

  const { message, notification } = await AppDataSource.transaction(async (manager) => {
    const saved = await manager.save(
      manager.create(ChatMessage, { threadId, sender, senderId: user.id, body: text, readAt: null }),
    );
    await manager.update(ChatThread, threadId, { lastMessageAt: saved.createdAt });
    await manager
      .createQueryBuilder()
      .update(ChatThreadSetting)
      .set({ hiddenAt: null })
      .where('thread_id = :threadId AND hidden_at IS NOT NULL', { threadId })
      .execute();
    const recipientSettings = await manager.findOne(ChatThreadSetting, {
      where: { threadId, userId: recipientId },
    });
    const notification = recipientSettings?.muted ? null : await persistForUser(manager, {
      userId: recipientId,
      type: NotificationType.CHAT_MESSAGE,
      title: `Tin nhắn mới từ ${senderName}`,
      body: text,
      chatThreadId: thread.id,
    });
    return { message: saved, notification };
  });

  const dto = toMessageDto(message);
  realtime.users([thread.playerId, venue.ownerId], 'chat.message_created', {
    threadId: dto.threadId,
    venueId: thread.venueId,
    playerId: thread.playerId,
    message: dto,
  });
  if (notification) publishCreated(notification);
  return dto;
}

/** Hides or mutes a thread for this participant only. */
export async function updateThreadSettings(
  threadId: number,
  input: { muted: boolean; hidden: boolean },
  user: AuthUser,
) {
  const { thread, venue } = await loadThread(threadId, user);
  participantSide(thread, venue, user);
  await settingsRepo().upsert(
    {
      threadId,
      userId: user.id,
      muted: input.muted,
      hiddenAt: input.hidden ? new Date() : null,
    },
    ['threadId', 'userId'],
  );
  return { muted: input.muted, hidden: input.hidden };
}

/** Marks every message the other side sent as read by the user. */
export async function markRead(threadId: number, user: AuthUser) {
  const { thread, venue } = await loadThread(threadId, user);
  const reader = participantSide(thread, venue, user);
  const readAt = new Date();

  const { affected } = await messageRepo().update(
    { threadId, sender: otherSide(reader), readAt: IsNull() },
    { readAt },
  );
  const updated = affected ?? 0;
  if (updated > 0) {
    realtime.users([thread.playerId, venue.ownerId], 'chat.thread_read', {
      threadId: String(threadId),
      venueId: thread.venueId,
      playerId: thread.playerId,
      reader,
      readAt: readAt.toISOString(),
    });
  }
  return { updated, readAt: readAt.toISOString() };
}
