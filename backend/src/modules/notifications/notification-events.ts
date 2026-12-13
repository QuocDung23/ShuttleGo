import type { EntityManager } from 'typeorm';
import {
  BookingStatus,
  NotificationType,
  PaymentStatus,
  ReportStatus,
  VenueStatus,
} from '@/common/enums.js';
import { Notification } from '@/modules/notifications/notification.entity.js';

/**
 * In-app notifications written by business events. Each builder returns the
 * rows to insert; `notify` writes them, preferably in the same transaction as
 * the change they describe so a rolled-back change leaves no notification.
 */
export type NewNotification = {
  /** Recipients without an account (walk-in customers) are skipped. */
  userId: number | null | undefined;
  type: NotificationType;
  title: string;
  body: string;
  bookingId?: number | null;
};

/**
 * Writes the rows and returns them as saved, so the caller can publish them
 * (`publishCreated`) once the surrounding transaction has committed.
 */
export async function notify(manager: EntityManager, items: NewNotification[]): Promise<Notification[]> {
  const rows = items.flatMap((item) =>
    typeof item.userId === 'number' ? [{ ...item, userId: item.userId, bookingId: item.bookingId ?? null }] : [],
  );
  if (rows.length === 0) return [];
  const result = await manager.insert(Notification, rows);
  const generated = result?.generatedMaps ?? [];
  return rows.map((row, index) =>
    Object.assign(new Notification(), { isRead: false, createdAt: new Date() }, row, generated[index]),
  );
}

type BookingSnapshot = {
  id: number;
  code: string;
  bookingDate: string;
  startTime: string;
  endTime: string;
  status: BookingStatus;
  paymentStatus: PaymentStatus;
  playerId: number | null;
  cancelReason?: string | null;
};

type BookingContext = {
  venueName?: string | null;
  courtName?: string | null;
  ownerId?: number | null;
};

const hhmm = (time: string) => time.slice(0, 5);
const ddmmyyyy = (date: string) => date.split('-').reverse().join('/');

/** e.g. "Sân 2 · Sân ABC, 18:00–20:00 ngày 07/01/2030 (mã SG7K2M9QXA)" */
function describeBooking(booking: BookingSnapshot, ctx: BookingContext) {
  const place = [ctx.courtName, ctx.venueName].filter(Boolean).join(' · ');
  const when = `${hhmm(booking.startTime)}–${hhmm(booking.endTime)} ngày ${ddmmyyyy(booking.bookingDate)}`;
  return `${place ? `${place}, ` : ''}${when} (mã ${booking.code})`;
}

/**
 * Status / payment changes made by an owner or admin. Both parties of the
 * booking (player and venue owner) are told, except whoever made the change.
 */
export function bookingChangeNotifications(
  before: BookingSnapshot,
  after: BookingSnapshot,
  ctx: BookingContext,
  actorId: number,
): NewNotification[] {
  const recipients = [...new Set([after.playerId, ctx.ownerId])].filter(
    (id): id is number => typeof id === 'number' && id !== actorId,
  );
  const what = describeBooking(after, ctx);
  const build = (type: NotificationType, title: string, body: string) =>
    recipients.map((userId) => ({ userId, type, title, body, bookingId: after.id }));

  if (after.status !== before.status) {
    if (after.status === BookingStatus.CONFIRMED) {
      return build(NotificationType.BOOKING_CONFIRMED, 'Đặt sân đã được xác nhận', `Lịch ${what} đã được xác nhận.`);
    }
    if (after.status === BookingStatus.CANCELLED) {
      const reason = after.cancelReason ? ` Lý do: ${after.cancelReason}` : '';
      return build(NotificationType.BOOKING_CANCELLED, 'Đặt sân đã bị hủy', `Lịch ${what} đã bị hủy.${reason}`);
    }
  }
  if (after.paymentStatus !== before.paymentStatus && after.paymentStatus === PaymentStatus.PAID) {
    return build(NotificationType.PAYMENT_RECEIVED, 'Đã xác nhận thanh toán', `Thanh toán cho lịch ${what} đã được xác nhận.`);
  }
  return [];
}

/** Player reported a transfer: this is when the owner first sees the booking. */
export function paymentReportedNotifications(booking: BookingSnapshot, ctx: BookingContext): NewNotification[] {
  return [
    {
      userId: ctx.ownerId,
      type: NotificationType.PAYMENT_REPORTED,
      title: 'Đơn đặt sân mới chờ xác nhận',
      body: `Người chơi đã báo chuyển khoản cho lịch ${describeBooking(booking, ctx)}. Vui lòng kiểm tra và xác nhận.`,
      bookingId: booking.id,
    },
  ];
}

export function venueReviewNotifications(venue: {
  name: string;
  ownerId: number;
  status: VenueStatus;
  reviewNote?: string | null;
}): NewNotification[] {
  const note = venue.reviewNote ? ` Ghi chú: ${venue.reviewNote}` : '';
  switch (venue.status) {
    case VenueStatus.APPROVED:
      return [{
        userId: venue.ownerId,
        type: NotificationType.VENUE_APPROVED,
        title: 'Sân đã được duyệt',
        body: `Sân "${venue.name}" đã được duyệt và bắt đầu nhận đặt sân.${note}`,
      }];
    case VenueStatus.REJECTED:
      return [{
        userId: venue.ownerId,
        type: NotificationType.VENUE_REJECTED,
        title: 'Hồ sơ sân bị từ chối',
        body: `Hồ sơ sân "${venue.name}" chưa được duyệt. Bạn có thể chỉnh sửa và gửi lại.${note}`,
      }];
    case VenueStatus.SUSPENDED:
      return [{
        userId: venue.ownerId,
        type: NotificationType.SYSTEM,
        title: 'Sân bị tạm ngưng',
        body: `Sân "${venue.name}" đã bị tạm ngưng hoạt động.${note}`,
      }];
    default:
      return [];
  }
}

const REPORT_STATUS_LABEL: Record<ReportStatus, string> = {
  [ReportStatus.PENDING]: 'chờ xử lý',
  [ReportStatus.IN_PROGRESS]: 'đang xử lý',
  [ReportStatus.RESOLVED]: 'đã giải quyết',
  [ReportStatus.REJECTED]: 'bị từ chối',
};

export function reportUpdatedNotifications(
  before: { status: ReportStatus },
  after: { id: number; reporterId: number; status: ReportStatus; adminNote?: string | null },
): NewNotification[] {
  if (after.status === before.status) return [];
  const note = after.adminNote ? ` Phản hồi: ${after.adminNote}` : '';
  return [{
    userId: after.reporterId,
    type: NotificationType.REPORT_UPDATED,
    title: 'Báo cáo của bạn đã được cập nhật',
    body: `Báo cáo #${after.id} chuyển sang trạng thái "${REPORT_STATUS_LABEL[after.status]}".${note}`,
  }];
}
