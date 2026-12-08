import { Injectable, Logger } from '@nestjs/common';
import { type HistoryItem, HistoryRepository } from './history.repository.js';

export const PAGE_SIZE = 20;
const MAX_PAGE = 10_000;

export interface HistoryPage {
  items: HistoryItem[];
  page: number;
  hasMore: boolean;
}

@Injectable()
export class HistoryService {
  private readonly logger = new Logger(HistoryService.name);

  constructor(private readonly history: HistoryRepository) {}

  /** A failure is logged, not thrown: the user still gets their transcript. */
  async record(userId: string, videoId: string, url: string): Promise<void> {
    try {
      await this.history.record(userId, videoId, url);
    } catch (error) {
      this.logger.error(`Could not save history for video ${videoId}`, error);
    }
  }

  /** `page` is untrusted: anything that is not a positive number means 1. */
  async list(userId: string, page: unknown): Promise<HistoryPage> {
    const wanted = Number(page);
    const current =
      Number.isInteger(wanted) && wanted > 0 ? Math.min(wanted, MAX_PAGE) : 1;
    // One extra row shows whether another page exists.
    const rows = await this.history.list(
      userId,
      PAGE_SIZE + 1,
      (current - 1) * PAGE_SIZE,
    );
    return {
      items: rows.slice(0, PAGE_SIZE),
      page: current,
      hasMore: rows.length > PAGE_SIZE,
    };
  }
}
