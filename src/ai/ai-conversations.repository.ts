import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, MoreThanOrEqual } from 'typeorm';
import { AiConversation } from './entities/ai-conversation.entity.js';
import { AiConversationMessage } from './entities/ai-conversation-message.entity.js';

@Injectable()
export class AiConversationsRepository {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  async findOrCreateConversation(userId: string, videoId: string): Promise<AiConversation> {
    const repo = this.dataSource.getRepository(AiConversation);
    const existing = await repo.findOne({ where: { userId, videoId } });
    if (existing) return existing;
    return repo.save({ userId, videoId });
  }

  async addMessage(conversationId: string, question: string, answer: string, tokensUsed?: number): Promise<AiConversationMessage> {
    const repo = this.dataSource.getRepository(AiConversationMessage);
    return repo.save({ conversationId, question, answer, tokensUsed });
  }

  async getConversationWithMessages(conversationId: string): Promise<AiConversation | null> {
    const repo = this.dataSource.getRepository(AiConversation);
    return repo.findOne({
      where: { id: conversationId },
      relations: { messages: true },
      order: { messages: { createdAt: 'ASC' } },
    });
  }

  async countUserVideosChattedToday(userId: string): Promise<number> {
    const repo = this.dataSource.getRepository(AiConversation);
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    return repo.count({
      where: { userId, createdAt: MoreThanOrEqual(oneDayAgo) },
    });
  }
}
