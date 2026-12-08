import { Injectable } from '@nestjs/common';
import { GuestSessionsRepository } from '../users/guest-sessions.repository.js';
import { resolveOwner } from '../users/functions/resolve-owner.js';
import { parseSupportConversation } from './functions/parse-support-conversation.js';
import { SupportRepository } from './support.repository.js';

export interface SavedSupportConversation {
  conversationId: string;
}

@Injectable()
export class SupportService {
  constructor(
    private readonly repo: SupportRepository,
    private readonly guests: GuestSessionsRepository,
  ) {}

  /**
   * Saves a finished chat for its owner. The website sends it when the customer starts
   * a new chat or leaves. Sending the same chat again returns the saved one, so a
   * repeat (for example after a retry) does not create a duplicate.
   */
  async save(body: unknown, userId?: string, guestToken?: string, now = new Date()): Promise<SavedSupportConversation> {
    const input = parseSupportConversation(body);
    const owner = await resolveOwner(this.guests, userId, guestToken);

    if (input.agentConversationId) {
      const existing = await this.repo.findByAgentConversation(owner, input.agentConversationId);
      if (existing) return { conversationId: existing.id };
    }
    const conversationId = await this.repo.saveConversation(owner, input.agentConversationId, input.messages, now);
    return { conversationId };
  }
}
