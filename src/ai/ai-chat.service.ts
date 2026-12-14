import { Injectable, ForbiddenException, NotFoundException, BadRequestException } from '@nestjs/common';
import { OpenAI } from 'openai';
import { TranscriptRepository } from '../transcript/transcript.repository.js';
import { tierOf } from '../users/functions/plan-rules.js';
import { UsersRepository } from '../users/users.repository.js';
import { AiConversationsRepository } from './ai-conversations.repository.js';
import type { AiConversationMessage } from './entities/ai-conversation-message.entity.js';

const CHAT_LIMITS = {
  free: 10,
  pro: 100,
};

const SYSTEM_PROMPT = `You are a helpful AI assistant that answers questions about video transcripts.
Your role is to:
1. Answer questions ONLY about the content of the provided transcript
2. If a question is not related to the transcript, respond with: "Your question is not related to the video content. Please ask questions about the video's transcript instead."
3. Be concise and helpful
4. Use timestamps when relevant (e.g., "At 2:30 in the video...")
5. If information is not in the transcript, say so clearly`;

@Injectable()
export class AiChatService {
  private openai: OpenAI;

  constructor(
    private readonly transcripts: TranscriptRepository,
    private readonly users: UsersRepository,
    private readonly conversations: AiConversationsRepository,
  ) {
    const apiKey = process.env.AI_API_KEY;
    if (!apiKey) throw new Error('AI_API_KEY is not configured');
    this.openai = new OpenAI({ apiKey });
  }

  async chat(userId: string, videoId: string, question: string): Promise<AiConversationMessage> {
    // Check user exists and get their plan
    const user = await this.users.findById(userId);
    if (!user) throw new NotFoundException('User not found');

    // Check subscription limit
    const limit = CHAT_LIMITS[tierOf(user.plan)];
    const videosChatted = await this.conversations.countUserVideosChattedToday(userId);
    if (videosChatted >= limit) {
      throw new ForbiddenException(`Daily chat limit (${limit} videos) reached. Try again tomorrow.`);
    }

    const ref = await this.transcripts.findOriginalRef(videoId);
    if (!ref) {
      throw new NotFoundException('Transcript not found for this video');
    }

    const transcript = await this.transcripts.findOriginal(videoId);
    if (!transcript) {
      throw new NotFoundException('Transcript not found for this video');
    }

    const transcriptText = transcript.segments.map((seg) => seg.text).join(' ');
    if (!transcriptText.trim()) {
      throw new BadRequestException('Transcript is empty');
    }

    const conversation = await this.conversations.findOrCreateConversation(userId, ref.videoId);

    // Call OpenAI
    const response = await this.openai.chat.completions.create({
      model: 'gpt-4-turbo',
      messages: [
        {
          role: 'system',
          content: `${SYSTEM_PROMPT}\n\nHere is the video transcript:\n\n${transcriptText}`,
        },
        {
          role: 'user',
          content: question,
        },
      ],
      temperature: 0.7,
      max_tokens: 1000,
    });

    const answer = response.choices[0]?.message?.content || 'No response generated';
    const tokensUsed = response.usage?.total_tokens || 0;

    // Store message
    const message = await this.conversations.addMessage(conversation.id, question, answer, tokensUsed);

    return message;
  }

  async getConversation(userId: string, conversationId: string) {
    const conversation = await this.conversations.getConversationWithMessages(conversationId);
    if (!conversation) {
      throw new NotFoundException('Conversation not found');
    }

    if (conversation.userId !== userId) {
      throw new ForbiddenException('You do not have access to this conversation');
    }

    return conversation;
  }
}
