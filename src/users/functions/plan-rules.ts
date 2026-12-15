// Plan rules from docs/subscription-plans.md. Pure functions, no database.

/** Plan values stored in users.plan and user_plan_changes (migration 0019). */
export const PLANS = ['free', 'pro_monthly', 'pro_yearly'] as const;
export type Plan = (typeof PLANS)[number];
/** The paid plans. Each has its own length. */
export type ProPlan = Exclude<Plan, 'free'>;
/** Anonymous visitors are 'guest'. They have no account, so no plan. */
export type Tier = 'guest' | 'free' | 'pro';

/** Length of the AI limit window. It starts at the first counted AI request. */
export const WINDOW_HOURS = 24;

/** How long each Pro plan lasts after an admin assigns it. */
export const PRO_DAYS: Record<ProPlan, number> = {
  pro_monthly: 31,
  pro_yearly: 365,
};

/**
 * AI requests allowed per AI feature in one window (docs/product.md section 6,
 * decided 2026-12-14). Each feature has its own count and window; see
 * ai-usage.repository.ts.
 */
export const AI_LIMITS: Record<Tier, number> = {
  guest: 10,
  free: 30,
  pro: 100,
};

const DAY_MS = 24 * 60 * 60 * 1000;

/** Both Pro plans give the Pro tier. Free and guests do not. */
export function tierOf(plan: Plan): 'free' | 'pro' {
  return plan === 'free' ? 'free' : 'pro';
}

/**
 * A paid plan lasts until planExpiresAt. A paid row with no end date is treated
 * as not expired (accounts made before expiry existed).
 */
export function isProActive(
  plan: Plan,
  planExpiresAt: Date | null,
  now: Date,
): boolean {
  return plan !== 'free' && (planExpiresAt === null || planExpiresAt > now);
}

/** When a Pro period of this plan, assigned at `now`, ends. */
export function proExpiry(plan: ProPlan, now: Date): Date {
  return new Date(now.getTime() + PRO_DAYS[plan] * DAY_MS);
}

/** Features a signed-in Free user can use, in addition to the summary. */
const FREE_FEATURES: readonly string[] = ['summary', 'clean_transcript', 'key_insights'];

/**
 * Guests get the AI summary only. Signed-in Free users also get the clean
 * transcript and key insights. Pro gets every AI feature.
 */
export function canUseFeature(tier: Tier, feature: string): boolean {
  if (tier === 'pro') return true;
  if (tier === 'free') return FREE_FEATURES.includes(feature);
  return feature === 'summary';
}
