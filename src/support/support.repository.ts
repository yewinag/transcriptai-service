import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import type { Owner } from '../users/functions/resolve-owner.js';
import type { SupportMessageInput } from './functions/parse-support-conversation.js';
import { SupportConversation } from './entities/support-conversation.entity.js';
import { SupportMessage } from './entities/support-message.entity.js';

@Injectable()
export class SupportRepository {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  /** A saved conversation with this agent id that belongs to this owner, or null. */
  findByAgentConversation(owner: Owner, agentConversationId: string): Promise<SupportConversation | null> {
    if (!owner.userId && !owner.guestSessionId) return Promise.resolve(null);
    return this.dataSource.getRepository(SupportConversation).findOne({
      where: owner.userId
        ? { userId: owner.userId, agentConversationId }
        : { guestSessionId: owner.guestSessionId as string, agentConversationId },
    });
  }

  /** Saves a finished conversation and its messages in one transaction. Returns the conversation id. */
  saveConversation(
    owner: Owner,
    agentConversationId: string | null,
    messages: SupportMessageInput[],
    now: Date,
  ): Promise<string> {
    return this.dataSource.transaction(async (manager) => {
      const conversations = manager.getRepository(SupportConversation);
      const saved = await conversations.save(
        conversations.create({
          ...owner,
          agentConversationId,
          createdAt: now,
          lastMessageAt: now,
          endedAt: now,
        }),
      );
      const rows = manager.getRepository(SupportMessage);
      await rows.save(
        messages.map((m) =>
          rows.create({ conversationId: saved.id, role: m.role, content: m.content, sources: m.sources, createdAt: now }),
        ),
      );
      return saved.id;
    });
  }
}
