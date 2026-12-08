import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { PRIMARY_ID, READ_ONLY, datetime, ubigint, varchar } from '../../database/columns.js';

// One message in a support conversation (migration 0015).
@Entity('support_messages')
export class SupportMessage {
  @PrimaryGeneratedColumn(PRIMARY_ID)
  id!: string;

  @Column(ubigint('conversation_id'))
  conversationId!: string;

  @Column(varchar('role', 20))
  role!: 'customer' | 'agent';

  @Column({ name: 'content', type: 'text' })
  content!: string;

  // Where an agent answer came from, as the agent server sent it. Its shape is not fixed yet.
  @Column({ name: 'sources', type: 'json', nullable: true })
  sources!: unknown[] | null;

  @Column(datetime('created_at', READ_ONLY))
  createdAt!: Date;
}
