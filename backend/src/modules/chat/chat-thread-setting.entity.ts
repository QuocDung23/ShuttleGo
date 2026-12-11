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
import { ChatThread } from '@/modules/chat/chat-thread.entity.js';
import { User } from '@/modules/users/user.entity.js';

/** Per-participant inbox state. Hiding a thread never deletes its messages. */
@Entity('chat_thread_settings')
@Unique('UQ_chat_thread_settings_thread_user', ['threadId', 'userId'])
@Index('IDX_chat_thread_settings_user_hidden', ['userId', 'hiddenAt'])
export class ChatThreadSetting {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id: number;

  @Column({ type: 'bigint' })
  threadId: number;

  @ManyToOne(() => ChatThread, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'thread_id', foreignKeyConstraintName: 'FK_chat_thread_settings_thread' })
  thread?: Relation<ChatThread>;

  @Column({ type: 'bigint' })
  userId: number;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id', foreignKeyConstraintName: 'FK_chat_thread_settings_user' })
  user?: Relation<User>;

  @Column({ type: 'boolean', default: false })
  muted: boolean;

  @Column({ type: 'timestamptz', nullable: true })
  hiddenAt: Date | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz' })
  updatedAt: Date;
}
