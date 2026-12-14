import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AnalyticsRepository } from './analytics.repository.js';
import {
  AdminRepository,
  type AccountView,
  type AdminUserDetailView,
  type AdminUserView,
  type AiUsageView,
  type PlanChangeView,
  type RecentPostView,
  type ReviewView,
  type SupportConversationDetail,
  type SupportConversationSummary,
} from './admin.repository.js';
import {
  dayKeys,
  fillDailySeries,
  parseDays,
  type DailyPoint,
} from './functions/build-analytics.js';
import {
  parseAiUsageFilters,
  parseId,
  parsePaging,
  parsePlanChange,
  parseSupportFilters,
  parseUserFilters,
} from './functions/parse-admin-input.js';

@Injectable()
export class AdminService {
  constructor(
    private readonly admin: AdminRepository,
    private readonly analyticsRepository: AnalyticsRepository,
  ) {}

  listUsers(query: Record<string, unknown>): Promise<{ items: AccountView[]; total: number }> {
    return this.admin.listUsers(parseUserFilters(query));
  }

  async changePlan(
    adminId: string,
    userIdParam: unknown,
    body: unknown,
  ): Promise<AdminUserView> {
    const userId = parseId(userIdParam, 'userId');
    const { plan, note } = parsePlanChange(body);
    const result = await this.admin.changePlan(adminId, userId, plan, note);
    if (result.status === 'not_found') throw new NotFoundException('User not found.');
    if (result.status === 'unchanged') {
      throw new BadRequestException(`The user is already on ${plan}.`);
    }
    return result.user;
  }

  async planHistory(userIdParam: unknown): Promise<PlanChangeView[]> {
    const history = await this.admin.planHistory(parseId(userIdParam, 'userId'));
    if (!history) throw new NotFoundException('User not found.');
    return history;
  }

  listAiUsage(query: Record<string, unknown>): Promise<{ items: AiUsageView[]; total: number }> {
    return this.admin.listAiUsage(parseAiUsageFilters(query));
  }

  async getUser(userIdParam: unknown): Promise<AdminUserDetailView> {
    const user = await this.admin.findUserDetail(parseId(userIdParam, 'userId'));
    if (!user) throw new NotFoundException('User not found.');
    return user;
  }

  async getAiUsage(idParam: unknown): Promise<AiUsageView> {
    const call = await this.admin.findAiUsage(parseId(idParam, 'id'));
    if (!call) throw new NotFoundException('AI call not found.');
    return call;
  }

  listSupportConversations(
    query: Record<string, unknown>,
  ): Promise<{ items: SupportConversationSummary[]; total: number }> {
    return this.admin.listSupportConversations(parseSupportFilters(query));
  }

  async listReviews(query: Record<string, unknown>): Promise<{ items: ReviewView[]; total: number }> {
    return this.admin.listReviews(parsePaging(query));
  }

  async listRecentPosts(query: Record<string, unknown>): Promise<{ items: RecentPostView[]; total: number }> {
    return this.admin.listRecentPosts(parsePaging(query));
  }

  async getSupportConversation(idParam: unknown): Promise<SupportConversationDetail> {
    const conversation = await this.admin.findSupportConversation(parseId(idParam, 'id'));
    if (!conversation) throw new NotFoundException('Conversation not found.');
    return conversation;
  }

  async analytics(query: Record<string, unknown>): Promise<{
    rangeDays: number;
    totals: { users: number; freeUsers: number; proUsers: number };
    daily: DailyPoint[];
    aiByFeature: { feature: string; calls: number }[];
  }> {
    const rangeDays = parseDays(query.days);
    const keys = dayKeys(rangeDays);
    const raw = await this.analyticsRepository.aggregate(new Date(`${keys[0]}T00:00:00Z`));

    const counts = {
      newUsers: new Map<string, number>(),
      aiCalls: new Map<string, number>(),
      aiTokens: new Map<string, number>(),
      supportChats: new Map<string, number>(),
    };
    for (const row of raw.daily) {
      if (row.table === 'users') counts.newUsers.set(row.day, row.n);
      if (row.table === 'ai') {
        counts.aiCalls.set(row.day, row.n);
        counts.aiTokens.set(row.day, row.tokens);
      }
      if (row.table === 'support') counts.supportChats.set(row.day, row.n);
    }
    const planCount = (plan: string) => raw.plans.find((p) => p.plan === plan)?.n ?? 0;

    return {
      rangeDays,
      totals: {
        users: raw.totalUsers,
        freeUsers: planCount('free'),
        proUsers: planCount('pro_monthly') + planCount('pro_yearly'),
      },
      daily: fillDailySeries(keys, counts),
      aiByFeature: raw.aiByFeature,
    };
  }
}
