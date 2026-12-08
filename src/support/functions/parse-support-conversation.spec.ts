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
    });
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
  ])('rejects %s', (_label, body) => {
    expect(() => parseSupportConversation(body)).toThrow(BadRequestException);
  });
});
