import {
  AI_LIMITS,
  PRO_DAYS,
  canUseFeature,
  isProActive,
  proExpiry,
  tierOf,
} from './plan-rules.js';

describe('plan rules', () => {
  const now = new Date('2026-12-08T10:00:00Z');
  const later = new Date('2026-12-09T10:00:00Z');
  const earlier = new Date('2026-12-07T10:00:00Z');
  const DAY_MS = 24 * 60 * 60 * 1000;

  it('sets the limits from the approved plan', () => {
    expect(AI_LIMITS).toEqual({ guest: 10, free: 30, pro: 100 });
  });

  it('gives both Pro plans the Pro tier', () => {
    expect(tierOf('free')).toBe('free');
    expect(tierOf('pro_monthly')).toBe('pro');
    expect(tierOf('pro_yearly')).toBe('pro');
  });

  it('keeps a Pro plan active until its end date', () => {
    expect(isProActive('pro_monthly', later, now)).toBe(true);
    expect(isProActive('pro_yearly', later, now)).toBe(true);
    expect(isProActive('pro_monthly', earlier, now)).toBe(false);
    expect(isProActive('pro_yearly', now, now)).toBe(false);
  });

  it('treats a Pro row without an end date as active', () => {
    expect(isProActive('pro_monthly', null, now)).toBe(true);
  });

  it('is never Pro when the plan is free', () => {
    expect(isProActive('free', later, now)).toBe(false);
  });

  it('ends monthly Pro 31 days after assignment', () => {
    expect(PRO_DAYS.pro_monthly).toBe(31);
    expect(proExpiry('pro_monthly', now).getTime() - now.getTime()).toBe(31 * DAY_MS);
  });

  it('ends yearly Pro 365 days after assignment', () => {
    expect(PRO_DAYS.pro_yearly).toBe(365);
    expect(proExpiry('pro_yearly', now).getTime() - now.getTime()).toBe(365 * DAY_MS);
  });

  it.each([
    ['guest', 'summary', true],
    ['free', 'summary', true],
    ['free', 'key_insights', true],
    ['free', 'clean_transcript', true],
    ['free', 'structured_notes', false],
    ['guest', 'key_insights', false],
    ['guest', 'clean_transcript', false],
    ['pro', 'summary', true],
    ['pro', 'key_insights', true],
    ['pro', 'structured_notes', true],
    ['pro', 'clean_transcript', true],
  ] as const)('%s may use %s: %s', (tier, feature, expected) => {
    expect(canUseFeature(tier, feature)).toBe(expected);
  });
});
