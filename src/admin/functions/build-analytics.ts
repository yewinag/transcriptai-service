import { BadRequestException } from '@nestjs/common';

// Turns per-day counts from the database into a continuous series, so days with no activity show as 0.

export const MAX_ANALYTICS_DAYS = 365;

export function parseDays(value: unknown): number {
  if (value === undefined) return 30;
  const days = Number(value);
  if (!Number.isInteger(days) || days < 1 || days > MAX_ANALYTICS_DAYS) {
    throw new BadRequestException(`days must be between 1 and ${MAX_ANALYTICS_DAYS}.`);
  }
  return days;
}

/** YYYY-MM-DD in UTC. */
export function utcDayKey(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** The last `days` UTC days, oldest first, ending today. */
export function dayKeys(days: number, now: Date = new Date()): string[] {
  const keys: string[] = [];
  for (let back = days - 1; back >= 0; back--) {
    keys.push(
      utcDayKey(
        new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - back)),
      ),
    );
  }
  return keys;
}

export interface DailyCounts {
  newUsers: Map<string, number>;
  aiCalls: Map<string, number>;
  aiTokens: Map<string, number>;
  supportChats: Map<string, number>;
}

export interface DailyPoint {
  date: string;
  newUsers: number;
  aiCalls: number;
  aiTokens: number;
  supportChats: number;
}

export function fillDailySeries(keys: string[], counts: DailyCounts): DailyPoint[] {
  return keys.map((date) => ({
    date,
    newUsers: counts.newUsers.get(date) ?? 0,
    aiCalls: counts.aiCalls.get(date) ?? 0,
    aiTokens: counts.aiTokens.get(date) ?? 0,
    supportChats: counts.supportChats.get(date) ?? 0,
  }));
}
