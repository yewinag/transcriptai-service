import { BadRequestException } from '@nestjs/common';

export const MAX_MESSAGES = 300;
export const CUSTOMER_MESSAGE_MAX = 1000;
export const AGENT_MESSAGE_MAX = 10000;
/** The agent's agent_conversation_id: a short text id, kept as sent. */
export const AGENT_ID_MAX = 100;

export interface SupportMessageInput {
  role: 'customer' | 'agent';
  content: string;
  sources: unknown[] | null;
}

export type SupportSatisfactionInput = 'satisfied' | 'dissatisfied';

export interface SupportConversationInput {
  /** The agent's id for this chat. Used to recognise a repeated save of the same chat. */
  agentConversationId: string | null;
  messages: SupportMessageInput[];
  /** True when the chat is finished (new chat, or leaving the website). False for an interim save. */
  ended: boolean;
  /** The customer's thumbs vote, if they gave one. Null leaves any stored vote as it is. */
  satisfaction: SupportSatisfactionInput | null;
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const charLength = (text: string): number => Array.from(text).length;

function parseMessage(value: unknown, index: number): SupportMessageInput {
  if (!isObject(value)) throw new BadRequestException(`Message ${index + 1} is not valid.`);
  const { role, content, sources } = value;
  if (role !== 'customer' && role !== 'agent') {
    throw new BadRequestException(`Message ${index + 1} must be from the customer or the agent.`);
  }
  const max = role === 'customer' ? CUSTOMER_MESSAGE_MAX : AGENT_MESSAGE_MAX;
  const text = typeof content === 'string' ? content.trim() : '';
  if (text === '' || charLength(text) > max) {
    throw new BadRequestException(`Message ${index + 1} is required and must be at most ${max} characters.`);
  }
  return {
    role,
    content: text,
    sources: role === 'agent' && Array.isArray(sources) ? sources : null,
  };
}

function parseEnded(value: unknown): boolean {
  if (value === undefined || value === null) return true;
  if (typeof value !== 'boolean') throw new BadRequestException('ended must be true or false.');
  return value;
}

function parseSatisfaction(value: unknown): SupportSatisfactionInput | null {
  if (value === undefined || value === null) return null;
  if (value !== 'satisfied' && value !== 'dissatisfied') {
    throw new BadRequestException('satisfaction must be satisfied or dissatisfied.');
  }
  return value;
}

/**
 * Checks a chat sent from the website. Throws BadRequestException with the first problem.
 * `ended` defaults to true, the meaning of a save before interim saves existed.
 */
export function parseSupportConversation(body: unknown): SupportConversationInput {
  if (!isObject(body)) throw new BadRequestException('Conversation is required.');
  const { agentConversationId, messages } = body;
  const ended = parseEnded(body.ended);
  const satisfaction = parseSatisfaction(body.satisfaction);

  if (!Array.isArray(messages) || messages.length === 0) {
    throw new BadRequestException('A conversation needs at least one message.');
  }
  if (messages.length > MAX_MESSAGES) {
    throw new BadRequestException(`A conversation can have at most ${MAX_MESSAGES} messages.`);
  }
  if (!messages.some((m) => isObject(m) && m.role === 'customer')) {
    throw new BadRequestException('A conversation needs at least one customer message.');
  }

  let cleanAgentId: string | null = null;
  if (agentConversationId !== undefined && agentConversationId !== null) {
    if (typeof agentConversationId !== 'string' || agentConversationId.trim() === '' ||
        agentConversationId.length > AGENT_ID_MAX) {
      throw new BadRequestException('Agent conversation id is not valid.');
    }
    cleanAgentId = agentConversationId;
  }

  if (satisfaction && !cleanAgentId) {
    throw new BadRequestException('A rating needs the agent conversation id.');
  }

  return {
    agentConversationId: cleanAgentId,
    messages: messages.map((m, i) => parseMessage(m, i)),
    ended,
    satisfaction,
  };
}
