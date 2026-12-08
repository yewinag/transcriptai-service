import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

export interface AnalyticsRaw {
  totalUsers: number;
  plans: { plan: string; n: number }[];
  daily: { table: 'users' | 'ai' | 'support'; day: string; n: number; tokens: number }[];
  aiByFeature: { feature: string; calls: number }[];
}

const dayString = (value: unknown): string =>
  value instanceof Date ? value.toISOString().slice(0, 10) : String(value).slice(0, 10);

@Injectable()
export class AnalyticsRepository {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  /** Counts for the dashboard. Grouped in the database; no individual rows are returned. */
  async aggregate(since: Date): Promise<AnalyticsRaw> {
    const [totals] = await this.dataSource.query('SELECT COUNT(*) AS n FROM users');
    const plans = await this.dataSource.query('SELECT plan, COUNT(*) AS n FROM users GROUP BY plan');
    const newUsers = await this.dataSource.query(
      'SELECT DATE(created_at) AS day, COUNT(*) AS n FROM users WHERE created_at >= ? GROUP BY day',
      [since],
    );
    const ai = await this.dataSource.query(
      `SELECT DATE(created_at) AS day, COUNT(*) AS n,
              COALESCE(SUM(COALESCE(input_tokens, 0) + COALESCE(output_tokens, 0)), 0) AS tokens
         FROM ai_usage_logs WHERE created_at >= ? GROUP BY day`,
      [since],
    );
    const support = await this.dataSource.query(
      'SELECT DATE(created_at) AS day, COUNT(*) AS n FROM support_conversations WHERE created_at >= ? GROUP BY day',
      [since],
    );
    const aiByFeature = await this.dataSource.query(
      `SELECT feature, COUNT(*) AS calls FROM ai_usage_logs
        WHERE created_at >= ? GROUP BY feature ORDER BY calls DESC`,
      [since],
    );

    return {
      totalUsers: Number(totals.n),
      plans: plans.map((row: Record<string, unknown>) => ({ plan: String(row.plan), n: Number(row.n) })),
      daily: [
        ...newUsers.map((row: Record<string, unknown>) => ({ table: 'users' as const, day: dayString(row.day), n: Number(row.n), tokens: 0 })),
        ...ai.map((row: Record<string, unknown>) => ({ table: 'ai' as const, day: dayString(row.day), n: Number(row.n), tokens: Number(row.tokens) })),
        ...support.map((row: Record<string, unknown>) => ({ table: 'support' as const, day: dayString(row.day), n: Number(row.n), tokens: 0 })),
      ],
      aiByFeature: aiByFeature.map((row: Record<string, unknown>) => ({ feature: String(row.feature), calls: Number(row.calls) })),
    };
  }
}
