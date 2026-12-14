import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { AiConversation } from './entities/ai-conversation.entity.js';
import { AiConversationMessage } from './entities/ai-conversation-message.entity.js';

@Injectable()
export class AiConversationsRepository {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  async findOrCreateConversation(userId: string, videoId: string): Promise<AiConversation> {
    const repo = this.dataSource.getRepository(AiConversation);
    const userIdNum = Number(userId);
    const videoIdNum = Number(videoId);

    let conversation = await repo.findOne({
      where: { userId: userIdNum, videoId: videoIdNum },
      relations: { messages: true },
    });

    if (!conversation) {
      conversation = await repo.save({
        userId: userIdNum,
        videoId: videoIdNum,
      });
    }

    return conversation;
  }

  async addMessage(conversationId: number, question: string, answer: string, tokensUsed?: number): Promise<AiConversationMessage> {
    const repo = this.dataSource.getRepository(AiConversationMessage);
    return repo.save({
      conversationId,
      question,
      answer,
      tokensUsed,
    });
  }

  async getConversationWithMessages(conversationId: number): Promise<AiConversation | null> {
    const repo = this.dataSource.getRepository(AiConversation);
    return repo.findOne({
      where: { id: conversationId },
      relations: { messages: true },
      order: { messages: { createdAt: 'ASC' } },
    });
  }

  async countUserVideosChattedToday(userId: string): Promise<number> {
    const repo = this.dataSource.getRepository(AiConversation);
    const userIdNum = Number(userId);
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    return repo.count({
      where: { userId: userIdNum, createdAt: { greaterThanOrEqual: oneDayAgo } as any },
    });
  }
}
