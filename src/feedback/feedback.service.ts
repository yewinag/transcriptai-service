import { Injectable } from '@nestjs/common';
import { GuestSessionsRepository } from '../users/guest-sessions.repository.js';
import { resolveOwner } from '../users/functions/resolve-owner.js';
import { FeedbackRepository } from './feedback.repository.js';
import { parseFeedback } from './functions/parse-feedback.js';

export interface FeedbackReceipt {
  id: string;
}

@Injectable()
export class FeedbackService {
  constructor(
    private readonly feedback: FeedbackRepository,
    private readonly guests: GuestSessionsRepository,
  ) {}

  /**
   * Stores feedback for the signed-in user, or else for the guest's browser session.
   * The database cannot require an owner (see migration 0014), so it is checked here.
   */
  async submit(body: unknown, userId?: string, guestToken?: string): Promise<FeedbackReceipt> {
    const input = parseFeedback(body);
    const owner = await resolveOwner(this.guests, userId, guestToken);
    const id = await this.feedback.insert({ ...input, ...owner });
    return { id };
  }
}
