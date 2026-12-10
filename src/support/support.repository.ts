import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, type EntityManager } from 'typeorm';
import type { Owner } from '../users/functions/resolve-owner.js';
import type { SupportConversationInput, SupportMessageInput } from './functions/parse-support-conversation.js';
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

  /** Saves a new conversation and its messages in one transaction. Returns the conversation id. */
  saveConversation(owner: Owner, input: SupportConversationInput, now: Date): Promise<string> {
    return this.dataSource.transaction(async (manager) => {
      const conversations = manager.getRepository(SupportConversation);
      const saved = await conversations.save(
        conversations.create({
          ...owner,
          agentConversationId: input.agentConversationId,
          createdAt: now,
          lastMessageAt: now,
          endedAt: input.ended ? now : null,
          satisfaction: input.satisfaction,
          ratedAt: input.satisfaction ? now : null,
        }),
      );
      await this.writeMessages(manager, saved.id, input.messages, now);
      return saved.id;
    });
  }

  /**
   * Replaces the messages of a saved conversation and updates its state, in one transaction. The vote is set only
   * when the save carries one, so an interim save never clears it. `endedAt` is set only by a finished save.
   */
  updateConversation(conversationId: string, input: SupportConversationInput, now: Date): Promise<void> {
    return this.dataSource.transaction(async (manager) => {
      const conversations = manager.getRepository(SupportConversation);
      const patch: Partial<SupportConversation> = { lastMessageAt: now };
      if (input.ended) patch.endedAt = now;
      if (input.satisfaction) {
        patch.satisfaction = input.satisfaction;
        patch.ratedAt = now;
      }
      await conversations.update({ id: conversationId }, patch);
      await manager.getRepository(SupportMessage).delete({ conversationId });
      await this.writeMessages(manager, conversationId, input.messages, now);
    });
  }

  private async writeMessages(
    manager: EntityManager,
    conversationId: string,
    messages: SupportMessageInput[],
    now: Date,
  ): Promise<void> {
    const rows = manager.getRepository(SupportMessage);
    await rows.save(
      messages.map((m) =>
        rows.create({ conversationId, role: m.role, content: m.content, sources: m.sources, createdAt: now }),
      ),
    );
  }
}
