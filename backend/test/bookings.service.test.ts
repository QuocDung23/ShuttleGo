import 'reflect-metadata';
import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import type { AuthUser } from '../src/common/auth.js';
import {
  BookingSource,
  BookingStatus,
  NotificationType,
  PaymentStatus,
  UserRole,
  VenueStatus,
} from '../src/common/enums.js';
import { HttpError } from '../src/common/http-error.js';
import { AppDataSource } from '../src/database/data-source.js';
import { Booking } from '../src/modules/bookings/booking.entity.js';
import type { CreateBookingInput } from '../src/modules/bookings/bookings.schema.js';
import * as bookings from '../src/modules/bookings/bookings.service.js';
import { Court } from '../src/modules/courts/court.entity.js';
import { Notification } from '../src/modules/notifications/notification.entity.js';
import { Venue } from '../src/modules/venues/venue.entity.js';

/**
 * Booking service rules (venue ownership, notifications), checked against an
 * in-memory fake of AppDataSource so the test needs no database.
 *
 * World: owner 1 manages venue 10 (courts 100, 101);
 *        owner 2 manages venue 20 (court 200);
 *        booking 1 is a walk-in on court 100, booking 2 belongs to player 5.
 */
const OWNER_A: AuthUser = { id: 1, role: UserRole.OWNER };
const OWNER_B: AuthUser = { id: 2, role: UserRole.OWNER };
const ADMIN: AuthUser = { id: 9, role: UserRole.ADMIN };
const PLAYER_ID = 5;

type Row = Record<string, unknown>;

/** Query builder stand-in: every builder call chains; getOne finds no clash. */
function fakeQueryBuilder(): unknown {
  const qb: unknown = new Proxy(
    {},
    {
      get(_target, prop) {
        if (prop === 'then') return undefined; // not a thenable
        if (prop === 'getOne') return async () => null;
        if (prop === 'execute') return async () => ({ raw: [], affected: 0 });
        return () => qb;
      },
    },
  );
  return qb;
}

let venues: Map<number, Row>;
let courts: Map<number, Row>;
let bookingRows: Map<number, Row>;
let saved: Row[];
let notifications: Row[];
const originals = {
  transaction: AppDataSource.transaction,
  getRepository: AppDataSource.getRepository,
};

const tableFor = (entity: unknown) =>
  entity === Venue ? venues : entity === Court ? courts : entity === Booking ? bookingRows : null;

/** Booking with its court and venue attached, as findOne loads it. */
function withRelations(row: Row) {
  const court = courts.get(row.courtId as number)!;
  return { ...row, court: { ...court, venue: venues.get(court.venueId as number) } };
}

const fakeManager = {
  async findOne(entity: unknown, options: { where: { id: number } }) {
    const row = tableFor(entity)?.get(options.where.id);
    if (!row) return null;
    return entity === Booking ? withRelations(row) : { ...row };
  },
  async findOneBy(entity: unknown, where: { id: number }) {
    const row = tableFor(entity)?.get(where.id);
    return row ? { ...row } : null;
  },
  create: (_entity: unknown, data: Row) => ({ ...data }),
  merge: (_entity: unknown, target: Row, ...sources: Row[]) => Object.assign(target, ...sources),
  async save(row: Row) {
    const id = (row.id as number | undefined) ?? 500 + saved.length;
    const stored: Row = { ...row, id };
    delete stored.court;
    saved.push(stored);
    bookingRows.set(id, stored);
    return stored;
  },
  async insert(entity: unknown, rows: Row[]) {
    assert.equal(entity, Notification);
    notifications.push(...rows);
  },
  createQueryBuilder: fakeQueryBuilder,
  async delete() {},
};

beforeEach(() => {
  venues = new Map([
    [10, { id: 10, name: 'Sân A', ownerId: OWNER_A.id, status: VenueStatus.APPROVED, operatingHours: [], priceRules: [] }],
    [20, { id: 20, name: 'Sân B', ownerId: OWNER_B.id, status: VenueStatus.APPROVED, operatingHours: [], priceRules: [] }],
  ]);
  courts = new Map([
    [100, { id: 100, name: 'Sân 1', venueId: 10, isActive: true }],
    [101, { id: 101, name: 'Sân 2', venueId: 10, isActive: true }],
    [200, { id: 200, name: 'Sân 1', venueId: 20, isActive: true }],
  ]);
  bookingRows = new Map([
    [
      1,
      {
        id: 1,
        code: 'SGTEST0001',
        courtId: 100,
        playerId: null,
        createdBy: OWNER_A.id,
        source: BookingSource.OWNER,
        status: BookingStatus.CONFIRMED,
        paymentStatus: PaymentStatus.PAID,
        holdExpiresAt: null,
        bookingDate: '2030-01-07',
        startTime: '08:00:00',
        endTime: '09:00:00',
      },
    ],
    [
      2,
      {
        id: 2,
        code: 'SGTEST0002',
        courtId: 101,
        playerId: PLAYER_ID,
        createdBy: PLAYER_ID,
        source: BookingSource.APP,
        status: BookingStatus.PENDING,
        paymentStatus: PaymentStatus.PENDING_VERIFICATION,
        holdExpiresAt: null,
        bookingDate: '2030-01-07',
        startTime: '18:00:00',
        endTime: '20:00:00',
      },
    ],
  ]);
  saved = [];
  notifications = [];

  const ds = AppDataSource as unknown as Row;
  ds.transaction = async (work: (manager: typeof fakeManager) => unknown) => work(fakeManager);
  ds.getRepository = (entity: unknown) => ({
    createQueryBuilder: fakeQueryBuilder,
    findBy: async () => [],
    findOne: async ({ where }: { where: { id: number } }) => {
      const row = tableFor(entity)?.get(where.id);
      return row && entity === Booking ? withRelations(row) : (row ?? null);
    },
  });
});

afterEach(() => {
  Object.assign(AppDataSource, originals);
});

/** Asserts the promise rejects with an HttpError of the given status. */
async function assertRejectsWith(promise: Promise<unknown>, status: number) {
  await assert.rejects(promise, (err: unknown) => {
    assert.ok(err instanceof HttpError, `expected HttpError, got ${String(err)}`);
    assert.equal(err.status, status);
    return true;
  });
}

const ownerBookingInput = (courtId: number): CreateBookingInput => ({
  courtId,
  contactName: 'Khách vãng lai',
  contactPhone: '0912345678',
  bookingDate: '2030-01-08',
  startTime: '10:00',
  endTime: '11:00',
  totalAmount: 100_000,
});

describe('create booking: venue ownership', () => {
  test("rejects an owner booking a court of another owner's venue, without saving", async () => {
    await assertRejectsWith(bookings.create(ownerBookingInput(200), OWNER_A), 403);
    assert.equal(saved.length, 0);
  });

  test('allows an owner to book a court of their own venue', async () => {
    const created = await bookings.create(ownerBookingInput(100), OWNER_A);
    assert.equal(created.courtId, 100);
    assert.equal(created.createdBy, OWNER_A.id);
    assert.equal(saved.length, 1);
  });

  test('allows an admin to book a court of any venue', async () => {
    const created = await bookings.create(ownerBookingInput(200), ADMIN);
    assert.equal(created.courtId, 200);
    assert.equal(saved.length, 1);
  });
});

describe('update booking: venue ownership', () => {
  test("rejects an owner moving their booking onto another owner's court", async () => {
    await assertRejectsWith(bookings.update(1, { courtId: 200 }, OWNER_A), 403);
    assert.equal(saved.length, 0);
    assert.equal(bookingRows.get(1)!.courtId, 100);
  });

  test("rejects the move even when the booking is cancelled in the same request", async () => {
    await assertRejectsWith(
      bookings.update(1, { courtId: 200, status: BookingStatus.CANCELLED }, OWNER_A),
      403,
    );
    assert.equal(saved.length, 0);
  });

  test("rejects an owner editing a booking on another owner's venue", async () => {
    await assertRejectsWith(bookings.update(1, { contactName: 'X' }, OWNER_B), 403);
    assert.equal(saved.length, 0);
  });

  test('allows an owner to move their booking to another court of the same venue', async () => {
    const updated = await bookings.update(1, { courtId: 101 }, OWNER_A);
    assert.equal(updated.courtId, 101);
    assert.equal(saved.length, 1);
  });

  test("allows an admin to move a booking onto any venue's court", async () => {
    const updated = await bookings.update(1, { courtId: 200 }, ADMIN);
    assert.equal(updated.courtId, 200);
  });
});

describe('update booking: notifications', () => {
  test('owner confirming a player booking notifies the player only', async () => {
    await bookings.update(
      2,
      { status: BookingStatus.CONFIRMED, paymentStatus: PaymentStatus.PAID },
      OWNER_A,
    );
    assert.equal(notifications.length, 1);
    const [notification] = notifications;
    assert.equal(notification.userId, PLAYER_ID);
    assert.equal(notification.type, NotificationType.BOOKING_CONFIRMED);
    assert.equal(notification.bookingId, 2);
    assert.match(String(notification.body), /Sân 2 · Sân A, 18:00–20:00 ngày 07\/01\/2030 \(mã SGTEST0002\)/);
  });

  test('admin cancelling a booking notifies both the player and the owner, with the reason', async () => {
    await bookings.update(
      2,
      { status: BookingStatus.CANCELLED, cancelReason: 'Sân bảo trì' },
      ADMIN,
    );
    assert.deepEqual(notifications.map((n) => n.userId).sort(), [OWNER_A.id, PLAYER_ID].sort());
    for (const notification of notifications) {
      assert.equal(notification.type, NotificationType.BOOKING_CANCELLED);
      assert.match(String(notification.body), /Lý do: Sân bảo trì/);
    }
  });

  test('marking a booking paid without a status change sends a payment notification', async () => {
    await bookings.update(2, { paymentStatus: PaymentStatus.PAID }, OWNER_A);
    assert.equal(notifications.length, 1);
    assert.equal(notifications[0].type, NotificationType.PAYMENT_RECEIVED);
  });

  test('walk-in bookings (no player account) notify nobody when the owner acts', async () => {
    await bookings.update(1, { status: BookingStatus.CANCELLED }, OWNER_A);
    assert.equal(notifications.length, 0);
  });

  test('edits that change neither status nor payment notify nobody', async () => {
    await bookings.update(2, { contactName: 'Tên mới' }, OWNER_A);
    assert.equal(notifications.length, 0);
  });

  test('a rejected update writes no notification', async () => {
    await assertRejectsWith(bookings.update(2, { status: BookingStatus.CONFIRMED }, OWNER_B), 403);
    assert.equal(notifications.length, 0);
  });
});
