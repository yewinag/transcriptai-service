import { Column, Entity, ManyToOne, PrimaryGeneratedColumn, type Relation } from 'typeorm';
import { AiConversation } from './ai-conversation.entity.js';
import { PRIMARY_ID, datetime, ubigint } from '../../database/columns.js';

@Entity('ai_conversation_messages')
export class AiConversationMessage {
  @PrimaryGeneratedColumn(PRIMARY_ID)
  id!: string;

  @Column(ubigint('conversation_id'))
  conversationId!: string;

  @ManyToOne(() => AiConversation, (conversation) => conversation.messages, {
    onDelete: 'CASCADE',
  })
  conversation?: Relation<AiConversation>;

  @Column('text')
  question!: string;

  @Column('longtext')
  answer!: string;

  @Column({ type: 'int', nullable: true })
  tokensUsed?: number;

  @Column(datetime('created_at'))
  createdAt!: Date;
}
