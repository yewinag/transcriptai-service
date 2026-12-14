import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { AiUsageLog } from '../ai/entities/ai-usage-log.entity.js';
import { User } from '../users/entities/user.entity.js';
import { UserPlanChange } from '../users/entities/user-plan-change.entity.js';
import { endExpiredPro } from '../users/functions/end-expired-pro.js';
import { isProActive, proExpiry } from '../users/functions/plan-rules.js';
import type { Plan } from './functions/parse-admin-input.js';

export interface AdminUserView {
  id: string;
  email: string;
  name: string | null;
  role: 'user' | 'admin';
  /** The plan that applies now: a Pro period that has ended shows as Free. */
  plan: Plan;
  /** When the Pro period ends. Null for Free accounts. */
  planExpiresAt: Date | null;
  createdAt: Date;
  lastLoginAt: Date | null;
}

/** One row of the Users list: a registered account, or a guest session (no email, name or plan). */
export interface AccountView {
  kind: 'registered' | 'guest';
  id: string;
  email: string | null;
  name: string | null;
  role: 'user' | 'admin' | null;
  plan: Plan | null;
  createdAt: Date;
  lastActiveAt: Date | null;
}

export interface PlanChangeView {
  id: string;
  oldPlan: Plan;
  newPlan: Plan;
  note: string | null;
  changedBy: string | null;
  createdAt: Date;
}

export interface AiUsageView {
  id: string;
  userId: string | null;
  userEmail: string | null;
  videoId: string | null;
  feature: string;
  outputLanguage: string;
  provider: string;
  model: string;
  status: string;
  errorCode: string | null;
  inputTokens: number | null;
  outputTokens: number | null;
  durationMs: number | null;
  createdAt: Date;
}

export interface SupportConversationSummary {
  id: string;
  customer: string;
  status: 'open' | 'ended';
  /** The customer's thumbs vote, or null when they have not voted. */
  satisfaction: 'satisfied' | 'dissatisfied' | null;
  messageCount: number;
  firstMessage: string | null;
  createdAt: Date;
  lastMessageAt: Date;
}

export interface SupportMessageView {
  id: string;
  role: 'customer' | 'agent';
  content: string;
  sources: unknown[] | null;
  createdAt: Date;
}

export interface SupportConversationDetail extends SupportConversationSummary {
  messages: SupportMessageView[];
}

export interface RecentPostView {
  videoId: string;
  title: string | null;
  channelName: string | null;
  thumbnailUrl: string | null;
  viewer: { kind: 'registered'; email: string } | { kind: 'guest'; guestId: string };
  lastViewedAt: Date;
}

/** A rating and written comment from the Contact or result page. Shown only to admins. */
export interface ReviewView {
  id: string;
  viewer: { kind: 'registered'; email: string } | { kind: 'guest'; guestId: string };
  page: 'contact' | 'result';
  youtubeVideoId: string | null;
  rating: number;
  title: string;
  description: string;
  createdAt: Date;
}

export interface AdminUserDetailView extends AdminUserView {
  aiCallCount: number;
  aiTokenTotal: number;
  lastAiCallAt: Date | null;
}

export type PlanChangeResult =
  | { status: 'not_found' }
  | { status: 'unchanged' }
  | { status: 'changed'; user: AdminUserView };

const toAdminUser = (user: User): AdminUserView => ({
  id: user.id,
  email: user.email,
  name: user.name,
  role: user.role,
  plan: isProActive(user.plan, user.planExpiresAt, new Date()) ? user.plan : 'free',
  planExpiresAt: user.plan !== 'free' ? user.planExpiresAt : null,
  createdAt: user.createdAt,
  lastLoginAt: user.lastLoginAt,
});

@Injectable()
export class AdminRepository {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  /**
   * Registered accounts and guest sessions, newest first. A text search only matches registered accounts,
   * because guests have no name or email.
   */
  async listUsers(filters: {
    type: 'all' | 'registered' | 'guest';
    search?: string;
    limit: number;
    offset: number;
  }): Promise<{ items: AccountView[]; total: number }> {
    const pattern = filters.search ? `%${escapeLike(filters.search)}%` : undefined;
    const parts: string[] = [];
    const params: unknown[] = [];

    if (filters.type !== 'guest') {
      const search = pattern ? 'WHERE (u.email LIKE ? OR u.name LIKE ?)' : '';
      if (pattern) params.push(pattern, pattern);
      parts.push(`SELECT 'registered' AS kind, CAST(u.id AS CHAR) AS id, u.email, u.name, u.role, u.plan,
                         u.created_at AS createdAt, u.last_login_at AS lastActiveAt
                    FROM users u ${search}`);
    }
    if (filters.type !== 'registered' && !pattern) {
      parts.push(`SELECT 'guest' AS kind, CAST(g.id AS CHAR) AS id, NULL AS email, NULL AS name, NULL AS role, NULL AS plan,
                         g.created_at AS createdAt, g.last_seen_at AS lastActiveAt
                    FROM guest_sessions g`);
    }
    const union = `(${parts.join(' UNION ALL ')}) accounts`;

    const [{ total }] = await this.dataSource.query(`SELECT COUNT(*) AS total FROM ${union}`, params);
    const rows: Array<Record<string, unknown>> = await this.dataSource.query(
      `SELECT * FROM ${union} ORDER BY createdAt DESC, id DESC LIMIT ? OFFSET ?`,
      [...params, filters.limit, filters.offset],
    );
    return {
      items: rows.map((row) => ({
        kind: row.kind as AccountView['kind'],
        id: String(row.id),
        email: (row.email as string | null) ?? null,
        name: (row.name as string | null) ?? null,
        role: (row.role as AccountView['role']) ?? null,
        plan: (row.plan as Plan | null) ?? null,
        createdAt: row.createdAt as Date,
        lastActiveAt: (row.lastActiveAt as Date | null) ?? null,
      })),
      total: Number(total),
    };
  }

  /** Returns null if the user does not exist. */
  async findUser(id: string): Promise<AdminUserView | null> {
    const user = await this.dataSource.getRepository(User).findOneBy({ id });
    return user ? toAdminUser(user) : null;
  }

  /** Changes the plan and records it in one transaction. The row lock stops two admins from racing. */
  async changePlan(
    adminId: string,
    userId: string,
    newPlan: Plan,
    note: string | null,
  ): Promise<PlanChangeResult> {
    return this.dataSource.transaction<PlanChangeResult>(async (manager) => {
      const user = await manager
        .getRepository(User)
        .createQueryBuilder('user')
        .setLock('pessimistic_write')
        .where('user.id = :userId', { userId })
        .getOne();
      if (!user) return { status: 'not_found' };
      // An ended Pro period is recorded as Free first, so a renewal is a normal change.
      const now = new Date();
      await endExpiredPro(manager, user, now);
      if (user.plan === newPlan) return { status: 'unchanged' };

      await manager.getRepository(User).update(
        { id: userId },
        {
          plan: newPlan,
          // A Pro plan lasts its own length from this assignment; Free has no end date.
          planExpiresAt: newPlan === 'free' ? null : proExpiry(newPlan, now),
        },
      );
      await manager.getRepository(UserPlanChange).insert({
        userId,
        changedByUserId: adminId,
        oldPlan: user.plan,
        newPlan,
        note,
      });
      user.plan = newPlan;
      return { status: 'changed', user: toAdminUser(user) };
    });
  }

  /** Returns null if the user does not exist. */
  async planHistory(userId: string): Promise<PlanChangeView[] | null> {
    if (!(await this.dataSource.getRepository(User).existsBy({ id: userId }))) return null;
    const rows = await this.dataSource
      .getRepository(UserPlanChange)
      .createQueryBuilder('change')
      .leftJoin(User, 'admin', 'admin.id = change.changedByUserId')
      .select([
        'change.id AS id',
        'change.oldPlan AS oldPlan',
        'change.newPlan AS newPlan',
        'change.note AS note',
        'change.createdAt AS createdAt',
        'admin.email AS changedBy',
      ])
      .where('change.userId = :userId', { userId })
      .orderBy('change.createdAt', 'DESC')
      .addOrderBy('change.id', 'DESC')
      .getRawMany<PlanChangeView>();
    return rows;
  }

  /** Summary only: counts and a short preview of the first customer message, never the full chat. */
  async listSupportConversations(filters: {
    status?: 'open' | 'ended';
    limit: number;
    offset: number;
  }): Promise<{ items: SupportConversationSummary[]; total: number }> {
    const where =
      filters.status === 'open'
        ? 'WHERE c.ended_at IS NULL'
        : filters.status === 'ended'
          ? 'WHERE c.ended_at IS NOT NULL'
          : '';
    const [{ total }] = await this.dataSource.query(
      `SELECT COUNT(*) AS total FROM support_conversations c ${where}`,
    );
    const rows: Array<Record<string, unknown>> = await this.dataSource.query(
      `SELECT c.id,
              COALESCE(u.email, CONCAT('Guest #', c.guest_session_id)) AS customer,
              CASE WHEN c.ended_at IS NULL THEN 'open' ELSE 'ended' END AS status,
              c.satisfaction,
              (SELECT COUNT(*) FROM support_messages m WHERE m.conversation_id = c.id) AS messageCount,
              (SELECT LEFT(m.content, 120) FROM support_messages m
                 WHERE m.conversation_id = c.id AND m.role = 'customer' ORDER BY m.id LIMIT 1) AS firstMessage,
              c.created_at AS createdAt,
              c.last_message_at AS lastMessageAt
         FROM support_conversations c
         LEFT JOIN users u ON u.id = c.user_id
         ${where}
        ORDER BY c.last_message_at DESC, c.id DESC
        LIMIT ? OFFSET ?`,
      [filters.limit, filters.offset],
    );
    return {
      items: rows.map((row) => ({
        id: String(row.id),
        customer: String(row.customer),
        status: row.status as 'open' | 'ended',
        satisfaction: (row.satisfaction as SupportConversationSummary['satisfaction']) ?? null,
        messageCount: Number(row.messageCount),
        firstMessage: (row.firstMessage as string | null) ?? null,
        createdAt: row.createdAt as Date,
        lastMessageAt: row.lastMessageAt as Date,
      })),
      total: Number(total),
    };
  }

  /** Returns null if the conversation does not exist. Includes every message, so only the detail view uses it. */
  async findSupportConversation(id: string): Promise<SupportConversationDetail | null> {
    const [row] = await this.dataSource.query(
      `SELECT c.id,
              COALESCE(u.email, CONCAT('Guest #', c.guest_session_id)) AS customer,
              CASE WHEN c.ended_at IS NULL THEN 'open' ELSE 'ended' END AS status,
              c.satisfaction,
              (SELECT COUNT(*) FROM support_messages m WHERE m.conversation_id = c.id) AS messageCount,
              (SELECT LEFT(m.content, 120) FROM support_messages m
                 WHERE m.conversation_id = c.id AND m.role = 'customer' ORDER BY m.id LIMIT 1) AS firstMessage,
              c.created_at AS createdAt,
              c.last_message_at AS lastMessageAt
         FROM support_conversations c
         LEFT JOIN users u ON u.id = c.user_id
        WHERE c.id = ?`,
      [id],
    );
    if (!row) return null;

    const messages: Array<Record<string, unknown>> = await this.dataSource.query(
      `SELECT m.id, m.role, m.content, m.sources, m.created_at AS createdAt
         FROM support_messages m
        WHERE m.conversation_id = ?
        ORDER BY m.id ASC`,
      [id],
    );
    return {
      id: String(row.id),
      customer: String(row.customer),
      status: row.status as 'open' | 'ended',
      satisfaction: (row.satisfaction as SupportConversationSummary['satisfaction']) ?? null,
      messageCount: Number(row.messageCount),
      firstMessage: (row.firstMessage as string | null) ?? null,
      createdAt: row.createdAt as Date,
      lastMessageAt: row.lastMessageAt as Date,
      messages: messages.map((message) => ({
        id: String(message.id),
        role: message.role as 'customer' | 'agent',
        content: String(message.content),
        sources: parseJsonArray(message.sources),
        createdAt: message.createdAt as Date,
      })),
    };
  }

  /** Returns null if the user does not exist. Counts only: no message or request content. */
  async findUserDetail(id: string): Promise<AdminUserDetailView | null> {
    const user = await this.dataSource.getRepository(User).findOneBy({ id });
    if (!user) return null;
    const usage = await this.dataSource
      .getRepository(AiUsageLog)
      .createQueryBuilder('log')
      .select('COUNT(*)', 'aiCallCount')
      .addSelect('COALESCE(SUM(log.inputTokens + log.outputTokens), 0)', 'aiTokenTotal')
      .addSelect('MAX(log.createdAt)', 'lastAiCallAt')
      .where('log.userId = :id', { id })
      .getRawOne<{ aiCallCount: string; aiTokenTotal: string; lastAiCallAt: Date | null }>();
    return {
      ...toAdminUser(user),
      aiCallCount: Number(usage?.aiCallCount ?? 0),
      aiTokenTotal: Number(usage?.aiTokenTotal ?? 0),
      lastAiCallAt: usage?.lastAiCallAt ?? null,
    };
  }

  /** Returns null if the call does not exist. */
  async findAiUsage(id: string): Promise<AiUsageView | null> {
    const row = await this.aiUsageQuery().where('log.id = :id', { id }).getRawOne<AiUsageView>();
    return row ?? null;
  }

  /**
   * Videos users have opened, one row per viewer and video, most recently opened first.
   * Reads video_requests, whose completed_at is updated each time the video is reopened.
   */
  async listRecentPosts(filters: {
    limit: number;
    offset: number;
  }): Promise<{ items: RecentPostView[]; total: number }> {
    const grouped = `SELECT v.youtube_video_id AS videoId, v.title, v.channel_name AS channelName,
                            v.thumbnail_url AS thumbnailUrl, u.id AS userId, u.email AS userEmail,
                            r.guest_session_id AS guestSessionId,
                            MAX(COALESCE(r.completed_at, r.created_at)) AS lastViewedAt
                       FROM video_requests r
                       JOIN videos v ON v.id = r.video_id
                       LEFT JOIN users u ON u.id = r.user_id
                      WHERE r.status = 'completed' AND r.deleted_at IS NULL
                      GROUP BY v.id, u.id, r.guest_session_id`;
    const [{ total }] = await this.dataSource.query(
      `SELECT COUNT(*) AS total FROM (${grouped}) posts`,
    );
    const rows: Array<Record<string, unknown>> = await this.dataSource.query(
      `${grouped} ORDER BY lastViewedAt DESC, videoId DESC LIMIT ? OFFSET ?`,
      [filters.limit, filters.offset],
    );
    return {
      items: rows.map((row) => ({
        videoId: String(row.videoId),
        title: (row.title as string | null) ?? null,
        channelName: (row.channelName as string | null) ?? null,
        thumbnailUrl: (row.thumbnailUrl as string | null) ?? null,
        viewer: row.userId !== null && row.userId !== undefined
          ? { kind: 'registered', email: String(row.userEmail) }
          : { kind: 'guest', guestId: String(row.guestSessionId) },
        lastViewedAt: row.lastViewedAt as Date,
      })),
      total: Number(total),
    };
  }

  /** Newest first. Joins users only to show the email; guest reviews show the guest session id. */
  async listReviews(filters: {
    limit: number;
    offset: number;
  }): Promise<{ items: ReviewView[]; total: number }> {
    const [{ total }] = await this.dataSource.query('SELECT COUNT(*) AS total FROM feedback');
    const rows: Array<Record<string, unknown>> = await this.dataSource.query(
      `SELECT f.id, f.user_id AS userId, u.email AS userEmail, f.guest_session_id AS guestSessionId,
              f.page, f.youtube_video_id AS youtubeVideoId, f.rating, f.title, f.description,
              f.created_at AS createdAt
         FROM feedback f
         LEFT JOIN users u ON u.id = f.user_id
        ORDER BY f.created_at DESC, f.id DESC
        LIMIT ? OFFSET ?`,
      [filters.limit, filters.offset],
    );
    return {
      items: rows.map((row) => ({
        id: String(row.id),
        viewer: row.userId !== null && row.userId !== undefined
          ? { kind: 'registered', email: String(row.userEmail) }
          : { kind: 'guest', guestId: String(row.guestSessionId) },
        page: row.page as ReviewView['page'],
        youtubeVideoId: (row.youtubeVideoId as string | null) ?? null,
        rating: Number(row.rating),
        title: String(row.title),
        description: String(row.description),
        createdAt: row.createdAt as Date,
      })),
      total: Number(total),
    };
  }

  private aiUsageQuery() {
    return this.dataSource
      .getRepository(AiUsageLog)
      .createQueryBuilder('log')
      .leftJoin(User, 'user', 'user.id = log.userId')
      .select([
        'log.id AS id',
        'log.userId AS userId',
        'user.email AS userEmail',
        'log.videoId AS videoId',
        'log.feature AS feature',
        'log.outputLanguage AS outputLanguage',
        'log.provider AS provider',
        'log.model AS model',
        'log.status AS status',
        'log.errorCode AS errorCode',
        'log.inputTokens AS inputTokens',
        'log.outputTokens AS outputTokens',
        'log.durationMs AS durationMs',
        'log.createdAt AS createdAt',
      ]);
  }

  async listAiUsage(filters: {
    userId?: string;
    from?: Date;
    to?: Date;
    limit: number;
    offset: number;
  }): Promise<{ items: AiUsageView[]; total: number }> {
    const query = this.aiUsageQuery();
    if (filters.userId) query.andWhere('log.userId = :userId', { userId: filters.userId });
    if (filters.from) query.andWhere('log.createdAt >= :from', { from: filters.from });
    if (filters.to) query.andWhere('log.createdAt <= :to', { to: filters.to });

    const total = await query.clone().getCount();
    const items = await query
      .orderBy('log.createdAt', 'DESC')
      .addOrderBy('log.id', 'DESC')
      .limit(filters.limit)
      .offset(filters.offset)
      .getRawMany<AiUsageView>();
    return { items, total };
  }}

// mysql2 may return JSON columns as text or as parsed values, depending on the driver setting.
const parseJsonArray = (value: unknown): unknown[] | null => {
  if (value === null || value === undefined) return null;
  const parsed = typeof value === 'string' ? JSON.parse(value) : value;
  return Array.isArray(parsed) ? parsed : null;
};

const escapeLike = (value: string) => value.replace(/[\\%_]/g, (char) => `\\${char}`);
