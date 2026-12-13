import 'reflect-metadata';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, afterEach, beforeEach, describe, test } from 'node:test';

// Must be set before image-storage is loaded: it reads UPLOAD_DIR once.
const uploadDir = mkdtempSync(join(tmpdir(), 'shuttlego-uploads-'));
process.env.UPLOAD_DIR = uploadDir;

const { NotificationType, UserRole, VenueStatus } = await import('../src/common/enums.js');
const { HttpError } = await import('../src/common/http-error.js');
const storage = await import('../src/common/image-storage.js');
const { AppDataSource } = await import('../src/database/data-source.js');
const { Notification } = await import('../src/modules/notifications/notification.entity.js');
const venues = await import('../src/modules/venues/venues.service.js');
const { reviewVenueSchema, updateVenueSchema } = await import('../src/modules/venues/venues.schema.js');

type Row = Record<string, unknown>;

const OWNER = { id: 1, role: UserRole.OWNER };
const ADMIN = { id: 9, role: UserRole.ADMIN };

// Smallest valid file headers for each supported format.
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0x10]);
const dataUrl = (bytes: Buffer, mime = 'image/png') => `data:${mime};base64,${bytes.toString('base64')}`;
const fileOf = (path: string) => join(uploadDir, path.replace('/uploads/', ''));
const readdir = () => readdirSync(uploadDir);

let venueRow: Row;
let notifications: Row[];
const originals = {
  transaction: AppDataSource.transaction,
  getRepository: AppDataSource.getRepository,
};

beforeEach(() => {
  venueRow = {
    id: 10,
    name: 'Sân A',
    ownerId: OWNER.id,
    status: VenueStatus.PENDING,
    coverImageUrl: null,
    bankQrImageUrl: null,
  };
  notifications = [];
  const repo = {
    findOneBy: async () => ({ ...venueRow }),
    findOne: async () => ({ ...venueRow }),
    merge: (target: Row, ...sources: Row[]) => Object.assign(target, ...sources),
    save: async (row: Row) => {
      venueRow = { ...row };
      return row;
    },
    remove: async () => undefined,
  };
  const manager = {
    save: repo.save,
    async insert(entity: unknown, rows: Row[]) {
      assert.equal(entity, Notification);
      notifications.push(...rows);
    },
  };
  const ds = AppDataSource as unknown as Row;
  ds.getRepository = () => repo;
  ds.transaction = async (work: (m: typeof manager) => unknown) => work(manager);
});

afterEach(() => {
  Object.assign(AppDataSource, originals);
});

after(() => {
  rmSync(uploadDir, { recursive: true, force: true });
});

async function assertRejectsWith(promise: Promise<unknown>, status: number) {
  await assert.rejects(promise, (err: unknown) => {
    assert.ok(err instanceof HttpError, `expected HttpError, got ${String(err)}`);
    assert.equal(err.status, status);
    return true;
  });
}

describe('venue review', () => {
  test('records the authenticated admin as reviewer, ignoring a client-sent reviewedBy', async () => {
    const input = reviewVenueSchema.parse({ status: 'approved', reviewedBy: 12345 });
    assert.equal('reviewedBy' in input, false);
    await venues.review(10, input, ADMIN);
    assert.equal(venueRow.reviewedBy, ADMIN.id);
  });

  test('approving notifies the owner', async () => {
    await venues.review(10, { status: VenueStatus.APPROVED }, ADMIN);
    assert.equal(notifications.length, 1);
    assert.equal(notifications[0].userId, OWNER.id);
    assert.equal(notifications[0].type, NotificationType.VENUE_APPROVED);
  });

  test('rejecting notifies the owner with the review note', async () => {
    await venues.review(10, { status: VenueStatus.REJECTED, reviewNote: 'Thiếu ảnh sân' }, ADMIN);
    assert.equal(notifications[0].type, NotificationType.VENUE_REJECTED);
    assert.match(String(notifications[0].body), /Thiếu ảnh sân/);
  });

  test('re-reviewing with the same status sends no new notification', async () => {
    await venues.review(10, { status: VenueStatus.PENDING, reviewNote: 'Đang xem' }, ADMIN);
    assert.equal(notifications.length, 0);
  });
});

describe('venue images', () => {
  test('an uploaded data URL is stored as a file and only its path is saved', async () => {
    await venues.update(10, { coverImageUrl: dataUrl(PNG) }, OWNER);
    const path = String(venueRow.coverImageUrl);
    assert.match(path, /^\/uploads\/[0-9a-f-]{36}\.png$/);
    assert.deepEqual(readFileSync(fileOf(path)), PNG);
  });

  test('replacing an image deletes the old file; keeping the path keeps it', async () => {
    await venues.update(10, { coverImageUrl: dataUrl(PNG) }, OWNER);
    const first = String(venueRow.coverImageUrl);

    await venues.update(10, { coverImageUrl: first, name: 'Tên mới' }, OWNER);
    assert.equal(venueRow.coverImageUrl, first);
    assert.ok(existsSync(fileOf(first)));

    await venues.update(10, { coverImageUrl: dataUrl(JPEG, 'image/jpeg') }, OWNER);
    assert.match(String(venueRow.coverImageUrl), /\.jpg$/);
    assert.equal(existsSync(fileOf(first)), false);
  });

  test("a venue cannot point at another stored file it does not already use", async () => {
    const foreign = await storage.saveDataUrlImage(dataUrl(PNG));
    await assertRejectsWith(venues.update(10, { bankQrImageUrl: foreign }, OWNER), 400);
    assert.equal(venueRow.bankQrImageUrl, null);
    assert.ok(existsSync(fileOf(foreign)), 'the other venue keeps its file');
  });

  test('files written for a failed update are removed', async () => {
    const before = new Set(readdir());
    const foreign = await storage.saveDataUrlImage(dataUrl(PNG));
    before.add(foreign.replace('/uploads/', ''));
    // Cover is valid and gets written first, then the QR path is rejected.
    await assertRejectsWith(
      venues.update(10, { coverImageUrl: dataUrl(PNG), bankQrImageUrl: foreign }, OWNER),
      400,
    );
    assert.deepEqual(new Set(readdir()), before);
  });

  test('deleting a venue deletes its stored images', async () => {
    await venues.update(10, { coverImageUrl: dataUrl(PNG) }, OWNER);
    const path = String(venueRow.coverImageUrl);
    await venues.remove(10, OWNER);
    assert.equal(existsSync(fileOf(path)), false);
  });

  test('the schema rejects local file URIs and other non-image values', () => {
    for (const value of ['file:///data/user/0/cache/a.jpg', 'javascript:alert(1)', '/uploads/../.env']) {
      assert.equal(updateVenueSchema.safeParse({ coverImageUrl: value }).success, false, value);
    }
    for (const value of [dataUrl(PNG), 'https://example.com/a.jpg', null]) {
      assert.equal(updateVenueSchema.safeParse({ coverImageUrl: value }).success, true, String(value));
    }
  });
});

describe('image storage', () => {
  test('rejects bytes that are not really an image, whatever the declared type', async () => {
    const fake = Buffer.from('<script>alert(1)</script>');
    await assertRejectsWith(storage.saveDataUrlImage(dataUrl(fake)), 400);
  });

  test('rejects images over the size limit', async () => {
    const big = Buffer.concat([PNG, Buffer.alloc(storage.MAX_IMAGE_BYTES)]);
    await assertRejectsWith(storage.saveDataUrlImage(dataUrl(big)), 400);
  });

  test('removeStoredImage only touches files this server stored', async () => {
    const outside = join(uploadDir, '..', `shuttlego-outside-${process.pid}.txt`);
    writeFileSync(outside, 'keep');
    try {
      await storage.removeStoredImage(`/uploads/../${outside}`);
      await storage.removeStoredImage('https://example.com/a.png');
      assert.ok(existsSync(outside));
    } finally {
      rmSync(outside, { force: true });
    }
  });
});
