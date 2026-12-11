import { spawn } from 'node:child_process';
import type { EntityManager } from 'typeorm';
import { notFound } from '@/common/http-error.js';
import { definedOnly, paginate, skipTake } from '@/common/validation.js';
import { AppDataSource } from '@/database/data-source.js';
import { Notification } from '@/modules/notifications/notification.entity.js';
import { realtime } from '@/realtime/realtime.js';
import type {
  CreateNotificationInput,
  QueryNotificationsInput,
  UpdateNotificationInput,
} from '@/modules/notifications/notifications.schema.js';

const repo = () => AppDataSource.getRepository(Notification);

type NotificationInput = Pick<CreateNotificationInput, 'userId' | 'type' | 'title' | 'body'> & {
  bookingId?: number | null;
  chatThreadId?: number | null;
};

export async function persistForUser(manager: EntityManager, input: NotificationInput) {
  const notifications = manager.getRepository(Notification);
  return notifications.save(notifications.create({
    ...input,
    bookingId: input.bookingId ?? null,
    chatThreadId: input.chatThreadId ?? null,
  }));
}

export function publishCreated(notification: Notification) {
  realtime.users([notification.userId], 'notification.created', {
    id: notification.id,
    type: notification.type,
    title: notification.title,
    body: notification.body,
    bookingId: notification.bookingId,
    chatThreadId: notification.chatThreadId,
    isRead: notification.isRead,
    createdAt: notification.createdAt.toISOString(),
  });

  const simulator = process.env.IOS_SIMULATOR_PUSH_DEVICE;
  const recipient = process.env.IOS_SIMULATOR_PUSH_USER_ID;
  if (
    process.env.NODE_ENV === 'production' ||
    process.platform !== 'darwin' ||
    !simulator ||
    recipient !== '*' && recipient !== String(notification.userId)
  ) return;

  const push = spawn('/usr/bin/xcrun', ['simctl', 'push', simulator, 'vn.shuttlego.app', '-'], {
    stdio: ['pipe', 'ignore', 'inherit'],
    timeout: 5_000,
  });
  push.on('error', (error) => console.warn('iOS Simulator push failed:', error.message));
  push.on('exit', (code, signal) => {
    if (code || signal) console.warn('iOS Simulator push failed:', code ?? signal);
  });
  push.stdin.on('error', (error) => console.warn('iOS Simulator push input failed:', error.message));
  push.stdin.end(JSON.stringify({
    aps: {
      alert: { title: notification.title, body: notification.body },
      sound: 'default',
    },
    notificationId: notification.id,
    ...(notification.bookingId != null && { bookingId: notification.bookingId }),
    ...(notification.chatThreadId != null && { chatThreadId: notification.chatThreadId }),
  }));
}

export async function findAll({ page, limit, ...filters }: QueryNotificationsInput) {
  const result = await repo().findAndCount({
    where: definedOnly(filters),
    order: { id: 'DESC' },
    ...skipTake({ page, limit }),
  });
  return paginate(result, { page, limit });
}

export async function findOne(id: number) {
  const notification = await repo().findOneBy({ id });
  if (!notification) throw notFound(`Notification #${id} not found`);
  return notification;
}

export async function create(input: CreateNotificationInput) {
  const saved = await repo().save(repo().create(input));
  publishCreated(saved);
  return saved;
}

export async function update(id: number, input: UpdateNotificationInput) {
  return repo().save(repo().merge(await findOne(id), input));
}

/** Marks every unread notification of a user as read. */
export async function markAllRead(userId: number) {
  const { affected } = await repo().update({ userId, isRead: false }, { isRead: true });
  return { updated: affected ?? 0 };
}

export async function remove(id: number) {
  await repo().remove(await findOne(id));
}
