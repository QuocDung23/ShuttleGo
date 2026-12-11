import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
  type Relation,
} from 'typeorm';
import { Booking } from '@/modules/bookings/booking.entity.js';
import { User } from '@/modules/users/user.entity.js';
import { Venue } from '@/modules/venues/venue.entity.js';

/**
 * A conversation between a player and the owner of a venue.
 * There is at most one thread per (venue, player) pair.
 */
@Entity('chat_threads')
@Unique('UQ_chat_threads_venue_player', ['venueId', 'playerId'])
@Index('IDX_chat_threads_player_last_message', ['playerId', 'lastMessageAt'])
@Index('IDX_chat_threads_venue_last_message', ['venueId', 'lastMessageAt'])
export class ChatThread {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id: number;

  @Column({ type: 'bigint' })
  venueId: number;

  @ManyToOne(() => Venue, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'venue_id', foreignKeyConstraintName: 'FK_chat_threads_venue' })
  venue?: Relation<Venue>;

  @Column({ type: 'bigint' })
  playerId: number;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'player_id', foreignKeyConstraintName: 'FK_chat_threads_player' })
  player?: Relation<User>;

  /** Booking the conversation was last opened from, shown as a card on top of the thread. */
  @Column({ type: 'bigint', nullable: true })
  bookingId: number | null;

  @ManyToOne(() => Booking, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'booking_id', foreignKeyConstraintName: 'FK_chat_threads_booking' })
  booking?: Relation<Booking> | null;

  /** Null until the first message: empty threads are hidden from thread lists. */
  @Column({ type: 'timestamptz', nullable: true })
  lastMessageAt: Date | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
