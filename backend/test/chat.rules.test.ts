import 'reflect-metadata';
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import type { AuthUser } from '../src/common/auth.js';
import { BookingStatus, ChatSender, UserRole } from '../src/common/enums.js';
import { HttpError } from '../src/common/http-error.js';
import {
  otherSide,
  participantSide,
  resolveOpenThread,
  viewerSide,
} from '../src/modules/chat/chat.rules.js';
import { sendMessageSchema } from '../src/modules/chat/chat.schema.js';
import { bookingLabel, toMessageDto, toThreadDto } from '../src/modules/chat/chat.view.js';
import type { ChatMessage } from '../src/modules/chat/chat-message.entity.js';
import type { ChatThread } from '../src/modules/chat/chat-thread.entity.js';

/** World: owner 1 runs venue 10; player 5 has a thread there; player 6 is a stranger. */
const OWNER: AuthUser = { id: 1, role: UserRole.OWNER };
const OTHER_OWNER: AuthUser = { id: 2, role: UserRole.OWNER };
const PLAYER: AuthUser = { id: 5, role: UserRole.PLAYER };
const STRANGER: AuthUser = { id: 6, role: UserRole.PLAYER };
const ADMIN: AuthUser = { id: 9, role: UserRole.ADMIN };
const venue = { id: 10, ownerId: OWNER.id };
const thread = { playerId: PLAYER.id };

function assertHttp(fn: () => unknown, status: number) {
  assert.throws(fn, (err: unknown) => {
    assert.ok(err instanceof HttpError, `expected HttpError, got ${String(err)}`);
    assert.equal(err.status, status);
    return true;
  });
}

describe('thread access', () => {
  test('player and venue owner are the two sides', () => {
    assert.equal(viewerSide(thread, venue, PLAYER), ChatSender.PLAYER);
    assert.equal(viewerSide(thread, venue, OWNER), ChatSender.OWNER);
  });

  test('admins can read but not act', () => {
    assert.equal(viewerSide(thread, venue, ADMIN), null);
    assertHttp(() => participantSide(thread, venue, ADMIN), 403);
  });

  test('other players and owners are refused', () => {
    assertHttp(() => viewerSide(thread, venue, STRANGER), 403);
    assertHttp(() => viewerSide(thread, venue, OTHER_OWNER), 403);
  });

  test('otherSide flips the side', () => {
    assert.equal(otherSide(ChatSender.PLAYER), ChatSender.OWNER);
    assert.equal(otherSide(ChatSender.OWNER), ChatSender.PLAYER);
  });
});

describe('opening a thread', () => {
  test('a player always opens a thread for themselves', () => {
    assert.deepEqual(resolveOpenThread({}, PLAYER, venue, null), {
      side: ChatSender.PLAYER,
      playerId: PLAYER.id,
    });
    assertHttp(() => resolveOpenThread({ playerId: STRANGER.id }, PLAYER, venue, null), 403);
  });

  test("a player cannot attach someone else's booking", () => {
    const booking = { venueId: 10, playerId: STRANGER.id };
    assertHttp(() => resolveOpenThread({}, PLAYER, venue, booking), 403);
    const own = { venueId: 10, playerId: PLAYER.id };
    assert.equal(resolveOpenThread({}, PLAYER, venue, own).playerId, PLAYER.id);
  });

  test('a booking must belong to the venue', () => {
    assertHttp(() => resolveOpenThread({}, PLAYER, venue, { venueId: 20, playerId: PLAYER.id }), 400);
  });

  test('the owner names the player directly or through a booking', () => {
    assert.deepEqual(resolveOpenThread({ playerId: PLAYER.id }, OWNER, venue, null), {
      side: ChatSender.OWNER,
      playerId: PLAYER.id,
    });
    const booking = { venueId: 10, playerId: PLAYER.id };
    assert.equal(resolveOpenThread({}, OWNER, venue, booking).playerId, PLAYER.id);
    assertHttp(() => resolveOpenThread({}, OWNER, venue, null), 400);
    assertHttp(() => resolveOpenThread({ playerId: STRANGER.id }, OWNER, venue, booking), 400);
  });

  test('walk-in bookings have nobody to chat with', () => {
    assertHttp(() => resolveOpenThread({}, OWNER, venue, { venueId: 10, playerId: null }), 400);
  });

  test("owners of other venues and admins cannot open threads", () => {
    assertHttp(() => resolveOpenThread({ playerId: PLAYER.id }, OTHER_OWNER, venue, null), 403);
    assertHttp(() => resolveOpenThread({ playerId: PLAYER.id }, ADMIN, venue, null), 403);
  });

  test('an owner cannot chat with themselves', () => {
    assertHttp(() => resolveOpenThread({ playerId: OWNER.id }, OWNER, venue, null), 400);
  });
});

describe('message input', () => {
  test('text is trimmed and must not be blank or too long', () => {
    assert.equal(sendMessageSchema.parse({ text: '  Xin chào  ' }).text, 'Xin chào');
    assert.equal(sendMessageSchema.safeParse({ text: '   ' }).success, false);
    assert.equal(sendMessageSchema.safeParse({ text: 'a'.repeat(2001) }).success, false);
  });
});

describe('response shapes', () => {
  const createdAt = new Date('2030-01-07T10:00:00.000Z');
  const message = {
    id: 42,
    threadId: 7,
    sender: ChatSender.OWNER,
    senderId: 1,
    body: 'Sân còn trống',
    readAt: null,
    createdAt,
  } as ChatMessage;

  test('messages match the client model', () => {
    assert.deepEqual(toMessageDto(message), {
      id: '42',
      threadId: '7',
      sender: 'owner',
      text: 'Sân còn trống',
      createdAt: '2030-01-07T10:00:00.000Z',
      readAt: null,
    });
  });

  test('booking label', () => {
    assert.equal(
      bookingLabel({ bookingDate: '2030-01-07', startTime: '18:00:00', endTime: '20:00:00', court: { name: 'Sân 2' } }),
      '18:00–20:00 · 07/01/2030 · Sân 2',
    );
  });

  test('threads carry venue, player, booking card and last message', () => {
    const dto = toThreadDto(
      {
        id: 7,
        venueId: 10,
        playerId: 5,
        bookingId: 3,
        lastMessageAt: createdAt,
        createdAt: new Date('2030-01-01T00:00:00.000Z'),
        venue: { name: 'Sân ABC', phone: '0901234567', coverImageUrl: null },
        player: { fullName: 'Nguyễn Văn A', phone: '0912345678', avatarUrl: null },
        booking: {
          id: 3,
          code: 'SG7K2M9QXA',
          status: BookingStatus.CONFIRMED,
          bookingDate: '2030-01-07',
          startTime: '18:00:00',
          endTime: '20:00:00',
          court: { name: 'Sân 2' },
        },
      } as unknown as ChatThread,
      { lastMessage: message, unreadCount: 2 },
    );
    assert.equal(dto.id, '7');
    assert.equal(dto.venueName, 'Sân ABC');
    assert.equal(dto.playerName, 'Nguyễn Văn A');
    assert.deepEqual(dto.booking, {
      id: 3,
      code: 'SG7K2M9QXA',
      label: '18:00–20:00 · 07/01/2030 · Sân 2',
      status: 'confirmed',
    });
    assert.equal(dto.lastMessage?.id, '42');
    assert.equal(dto.unreadCount, 2);
    assert.equal(dto.updatedAt, '2030-01-07T10:00:00.000Z');
  });
});
