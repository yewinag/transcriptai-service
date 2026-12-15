import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { Video } from '../videos/entities/video.entity.js';
import { WINDOW_HOURS } from '../users/functions/plan-rules.js';
import { AiUsageLog } from './entities/ai-usage-log.entity.js';

/** Who the request is counted against: a signed-in user, or a guest's browser session. */
export interface AiOwner {
  userId: string | null;
  guestSessionId: string | null;
}

export interface NewAiCall extends AiOwner {
  youtubeVideoId: string;
  feature: string;
  outputLanguage: string;
  provider: string;
  model: string;
}

export interface AiCallOutcome {
  status: 'succeeded' | 'failed';
  errorCode?: string;
  inputTokens?: number;
  outputTokens?: number;
  durationMs: number;
}

const LOCK = 'transcriptai.ai_limit';

/** SQL that picks one owner's rows: the user's, or else the guest session's. */
function ownerFilter(owner: AiOwner): [string, string[]] {
  if (owner.userId !== null) return ['user_id = ?', [owner.userId]];
  if (owner.guestSessionId !== null) return ['guest_session_id = ?', [owner.guestSessionId]];
  throw new Error('An AI call needs a user or a guest session.');
}

@Injectable()
export class AiUsageRepository {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  /**
   * Records one user request that is about to be made and returns its id, or
   * null if the owner's limit for this AI feature is used up in the current window.
   *
   * Each AI feature has its own count and window. The window starts at the
   * owner's first counted request for that feature and lasts WINDOW_HOURS.
   * Failed requests are not counted. The lock stops two requests from both
   * taking the last place.
   */
  async reserve(call: NewAiCall, limit: number): Promise<string | null> {
    const runner = this.dataSource.createQueryRunner();
    try {
      const [{ locked }] = await runner.query(
        'SELECT GET_LOCK(?, 5) AS locked',
        [LOCK],
      );
      if (Number(locked) !== 1) {
        throw new Error('Could not lock the AI usage count.');
      }
      try {
        const { used } = await this.usedInWindow(runner, call);
        if (used >= limit) return null;

        const { youtubeVideoId, ...values } = call;
        const video = await runner.manager.findOneBy(Video, { youtubeVideoId });
        const { identifiers } = await runner.manager.insert(AiUsageLog, {
          ...values,
          videoId: video?.id ?? null,
        });
        return String(identifiers[0].id);
      } finally {
        await runner.query('SELECT RELEASE_LOCK(?)', [LOCK]);
      }
    } finally {
      await runner.release();
    }
  }

  /**
   * Counted requests for this owner and this AI feature since the window
   * started. The window starts at the earliest counted request for the feature
   * that is still inside the last WINDOW_HOURS. If there is none, the window is
   * empty and used is 0.
   */
  private async usedInWindow(
    runner: { query: (sql: string, params?: unknown[]) => Promise<unknown[]> },
    call: NewAiCall,
  ): Promise<{ used: number }> {
    const [who, ownerParams] = ownerFilter(call);
    const counted = `${who} AND feature = ? AND status <> 'failed'`;
    const countedParams = [...ownerParams, call.feature];
    const [row] = (await runner.query(
      `SELECT COUNT(*) AS used FROM ai_usage_logs ` +
        `WHERE ${counted} AND created_at >= ( ` +
        `SELECT MIN(created_at) FROM ai_usage_logs ` +
        `WHERE ${counted} AND created_at > UTC_TIMESTAMP() - INTERVAL ${WINDOW_HOURS} HOUR)`,
      [...countedParams, ...countedParams],
    )) as { used: string | number }[];
    return { used: Number(row.used) };
  }

  async finish(id: string, outcome: AiCallOutcome): Promise<void> {
    await this.dataSource.manager.update(AiUsageLog, { id }, outcome);
  }
}
