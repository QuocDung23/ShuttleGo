import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  type Relation,
} from 'typeorm';
import { ChatSender } from '@/common/enums.js';
import { ChatThread } from '@/modules/chat/chat-thread.entity.js';
import { User } from '@/modules/users/user.entity.js';

@Entity('chat_messages')
@Index('IDX_chat_messages_thread_id', ['threadId', 'id'])
@Index('IDX_chat_messages_unread', ['threadId', 'sender'], { where: '"read_at" IS NULL' })
export class ChatMessage {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id: number;

  @Column({ type: 'bigint' })
  threadId: number;

  @ManyToOne(() => ChatThread, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'thread_id', foreignKeyConstraintName: 'FK_chat_messages_thread' })
  thread?: Relation<ChatThread>;

  @Column({ type: 'enum', enum: ChatSender, enumName: 'chat_sender' })
  sender: ChatSender;

  /** The account that wrote the message; kept null if that account is deleted. */
  @Column({ type: 'bigint', nullable: true })
  senderId: number | null;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'sender_id', foreignKeyConstraintName: 'FK_chat_messages_sender' })
  senderUser?: Relation<User> | null;

  @Column({ type: 'text' })
  body: string;

  /** Set when the other side opened the thread after this message arrived. */
  @Column({ type: 'timestamptz', nullable: true })
  readAt: Date | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
