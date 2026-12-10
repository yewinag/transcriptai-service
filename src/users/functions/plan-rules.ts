// Plan rules from docs/subscription-plans.md. Pure functions, no database.

export type Plan = 'free' | 'pro';
/** Anonymous visitors are 'guest'. They have no account, so no plan. */
export type Tier = 'guest' | Plan;

/** Length of the AI limit window. It starts at the first counted AI request. */
export const WINDOW_HOURS = 24;

/** How long a Pro period lasts after an admin assigns it. */
export const PRO_DAYS = 30;

/** AI requests allowed in one window. Pro's limit is one pool across all AI features. */
export const AI_LIMITS: Record<Tier, number> = {
  guest: 10,
  free: 40,
  pro: 40,
};

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Pro lasts until planExpiresAt. A Pro row with no end date is treated as not
 * expired (accounts made before expiry existed).
 */
export function isProActive(
  plan: Plan,
  planExpiresAt: Date | null,
  now: Date,
): boolean {
  return plan === 'pro' && (planExpiresAt === null || planExpiresAt > now);
}

/** When a Pro period assigned at `now` ends. */
export function proExpiry(now: Date): Date {
  return new Date(now.getTime() + PRO_DAYS * DAY_MS);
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
