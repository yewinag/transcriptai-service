import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { PRIMARY_ID, READ_ONLY, datetime, ubigint, varchar } from '../../database/columns.js';

// One customer-service chat (migrations 0015 and 0016). A chat is open until it is ended (the customer starts a new chat,
// or closes the website). A customer may have many conversations; the website shows only the current one.
@Entity('support_conversations')
export class SupportConversation {
  @PrimaryGeneratedColumn(PRIMARY_ID)
  id!: string;

  // Exactly one owner is set by the service, as for feedback.
  @Column(ubigint('user_id', { nullable: true }))
  userId!: string | null;

  @Column(ubigint('guest_session_id', { nullable: true }))
  guestSessionId!: string | null;

  // The conversation id the agent server returned. Sent back so the agent continues the same conversation.
  @Column(varchar('agent_conversation_id', 100, { nullable: true }))
  agentConversationId!: string | null;

  @Column(datetime('created_at', READ_ONLY))
  createdAt!: Date;

  @Column(datetime('last_message_at'))
  lastMessageAt!: Date;

  @Column(datetime('ended_at', { nullable: true }))
  endedAt!: Date | null;

  // The customer's thumbs vote: 'satisfied' or 'dissatisfied', or null. rated_at is set with it.
  @Column(varchar('satisfaction', 20, { nullable: true }))
  satisfaction!: SupportSatisfaction | null;

  @Column(datetime('rated_at', { nullable: true }))
  ratedAt!: Date | null;
}

export type SupportSatisfaction = 'satisfied' | 'dissatisfied';
