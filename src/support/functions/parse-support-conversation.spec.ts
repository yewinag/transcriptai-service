import { BadRequestException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import {
  AGENT_MESSAGE_MAX,
  CUSTOMER_MESSAGE_MAX,
  MAX_MESSAGES,
  parseSupportConversation,
} from './parse-support-conversation.js';

const customer = { role: 'customer', content: '  How do I translate?  ' };
const agent = { role: 'agent', content: 'Open a transcript and choose Burmese.', sources: [{ title: 'FAQ' }] };

describe('parseSupportConversation', () => {
  it('trims messages and keeps the agent id and sources', () => {
    expect(parseSupportConversation({ agentConversationId: 'agent-1', messages: [customer, agent] })).toEqual({
      agentConversationId: 'agent-1',
      messages: [
        { role: 'customer', content: 'How do I translate?', sources: null },
        { role: 'agent', content: 'Open a transcript and choose Burmese.', sources: [{ title: 'FAQ' }] },
      ],
      ended: true,
      satisfaction: null,
    });
  });

  it('treats a save without ended as a finished chat, and keeps an interim save open', () => {
    expect(parseSupportConversation({ messages: [customer] }).ended).toBe(true);
    expect(parseSupportConversation({ messages: [customer], ended: false }).ended).toBe(false);
  });

  it('keeps a thumbs vote, satisfied or dissatisfied', () => {
    const body = { agentConversationId: 'agent-1', messages: [customer, agent], ended: false };
    expect(parseSupportConversation({ ...body, satisfaction: 'satisfied' }).satisfaction).toBe('satisfied');
    expect(parseSupportConversation({ ...body, satisfaction: 'dissatisfied' }).satisfaction).toBe('dissatisfied');
  });

  it('accepts a chat with no agent id, such as one where the agent never answered', () => {
    const parsed = parseSupportConversation({ messages: [customer] });
    expect(parsed.agentConversationId).toBeNull();
  });

  it.each([
    ['not an object', 'text'],
    ['no messages', { messages: [] }],
    ['messages not a list', { messages: 'hi' }],
    ['only agent messages', { messages: [agent] }],
    ['unknown role', { messages: [{ role: 'system', content: 'x' }] }],
    ['blank message', { messages: [{ role: 'customer', content: '   ' }] }],
    ['customer message too long', { messages: [{ role: 'customer', content: 'a'.repeat(CUSTOMER_MESSAGE_MAX + 1) }] }],
    ['agent message too long', { messages: [customer, { role: 'agent', content: 'a'.repeat(AGENT_MESSAGE_MAX + 1) }] }],
    ['too many messages', { messages: Array.from({ length: MAX_MESSAGES + 1 }, () => customer) }],
    ['empty agent id', { agentConversationId: '  ', messages: [customer] }],
    ['numeric agent id', { agentConversationId: 5, messages: [customer] }],
    ['ended not a boolean', { messages: [customer], ended: 'yes' }],
    ['unknown vote', { agentConversationId: 'agent-1', messages: [customer], satisfaction: 'meh' }],
    ['vote without an agent id', { messages: [customer], satisfaction: 'satisfied' }],
  ])('rejects %s', (_label, body) => {
    expect(() => parseSupportConversation(body)).toThrow(BadRequestException);
  });
});
