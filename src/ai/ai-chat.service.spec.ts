import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { AiChatService } from './ai-chat.service.js';

const create = vi.fn();
vi.mock('openai', () => ({
  OpenAI: class {
    chat = { completions: { create } };
  },
}));

const transcript = {
  segments: [{ startMs: 0, endMs: 1000, text: 'Hello world' }],
};

function build(overrides: {
  ref?: { videoId: string; transcriptId: string } | null;
  plan?: 'free' | 'pro_monthly' | 'pro_yearly';
  chattedToday?: number;
} = {}) {
  const transcripts = {
    findOriginalRef: vi.fn(async () => (overrides.ref === undefined ? { videoId: '42', transcriptId: '7' } : overrides.ref)),
    findOriginal: vi.fn(async () => transcript),
  };
  const users = { findById: vi.fn(async () => ({ id: '1', plan: overrides.plan ?? 'free' })) };
  const conversations = {
    countUserVideosChattedToday: vi.fn(async () => overrides.chattedToday ?? 0),
    findOrCreateConversation: vi.fn(async () => ({ id: '99' })),
    addMessage: vi.fn(async (_c: string, question: string, answer: string) => ({ question, answer })),
    getConversationWithMessages: vi.fn(),
  };
  const service = new AiChatService(
    transcripts as never,
    users as never,
    conversations as never,
  );
  return { service, transcripts, conversations };
}

describe('AiChatService.chat', () => {
  beforeEach(() => {
    process.env.AI_API_KEY = 'test-key';
    create.mockReset();
    create.mockResolvedValue({
      choices: [{ message: { content: 'It is about greetings.' } }],
      usage: { total_tokens: 12 },
    });
  });

  it('saves the conversation against the internal video id, not the YouTube id', async () => {
    const { service, conversations } = build();

    await service.chat('1', 'jNQXAC9IVRw', 'What is this about?');

    expect(conversations.findOrCreateConversation).toHaveBeenCalledWith('1', '42');
    expect(conversations.addMessage).toHaveBeenCalledWith(
      '99',
      'What is this about?',
      'It is about greetings.',
      12,
    );
  });

  it('refuses a video with no stored transcript, without creating a conversation or calling OpenAI', async () => {
    const { service, conversations } = build({ ref: null });

    await expect(service.chat('1', 'aaaaaaaaaaa', 'Hi')).rejects.toThrow(NotFoundException);
    expect(conversations.findOrCreateConversation).not.toHaveBeenCalled();
    expect(create).not.toHaveBeenCalled();
  });

  it('stops a free user at the daily video limit', async () => {
    const { service } = build({ chattedToday: 10 });

    await expect(service.chat('1', 'jNQXAC9IVRw', 'Hi')).rejects.toThrow(ForbiddenException);
    expect(create).not.toHaveBeenCalled();
  });
});
