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
   * Saves a chat for its owner. The website sends it on every interim save (after an agent
   * reply, a vote, or hiding the chat) and on the finished save (new chat, or leaving). The
   * first save of a chat creates it; later saves with the same agent conversation id update
   * it, so a chat is never stored twice. A save from a chat the agent never answered is
   * always new, because there is no id to match it by.
   */
  async save(body: unknown, userId?: string, guestToken?: string, now = new Date()): Promise<SavedSupportConversation> {
    const input = parseSupportConversation(body);
    const owner = await resolveOwner(this.guests, userId, guestToken);

    if (input.agentConversationId) {
      const existing = await this.repo.findByAgentConversation(owner, input.agentConversationId);
      if (existing) {
        await this.repo.updateConversation(existing.id, input, now);
        return { conversationId: existing.id };
      }
    }
    const conversationId = await this.repo.saveConversation(owner, input, now);
    return { conversationId };
  }
}
