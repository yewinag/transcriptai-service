import {
  AI_LIMITS,
  PRO_DAYS,
  canUseFeature,
  isProActive,
  proExpiry,
} from './plan-rules.js';

describe('plan rules', () => {
  const now = new Date('2026-12-08T10:00:00Z');
  const later = new Date('2026-12-09T10:00:00Z');
  const earlier = new Date('2026-12-07T10:00:00Z');

  it('sets the limits from the approved plan', () => {
    expect(AI_LIMITS).toEqual({ guest: 10, free: 40, pro: 40 });
  });

  it('keeps Pro active until its end date', () => {
    expect(isProActive('pro', later, now)).toBe(true);
    expect(isProActive('pro', earlier, now)).toBe(false);
    expect(isProActive('pro', now, now)).toBe(false);
  });

  it('treats a Pro row without an end date as active', () => {
    expect(isProActive('pro', null, now)).toBe(true);
  });

  it('is never Pro when the plan is free', () => {
    expect(isProActive('free', later, now)).toBe(false);
  });

  it('ends Pro 30 days after assignment', () => {
    expect(proExpiry(now).getTime() - now.getTime()).toBe(
      PRO_DAYS * 24 * 60 * 60 * 1000,
    );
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
