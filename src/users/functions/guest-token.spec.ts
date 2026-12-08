import { GUEST_DAYS, guestExpiry, hashGuestToken, isGuestToken } from './guest-token.js';

describe('guest token', () => {
  const token = 'a'.repeat(43);

  it.each([token, 'AZaz09_-'.repeat(5) + 'AZa'])('accepts a 43-character base64url token', (value) => {
    expect(isGuestToken(value)).toBe(true);
  });

  it.each([
    undefined,
    '',
    'a'.repeat(42),
    'a'.repeat(44),
    'a'.repeat(42) + '+',
    'a'.repeat(42) + '=',
    ['a'.repeat(43)],
  ])('rejects %j', (value) => {
    expect(isGuestToken(value)).toBe(false);
  });

  it('stores a 64-character digest, never the token', () => {
    const digest = hashGuestToken(token);

    expect(digest).toMatch(/^[0-9a-f]{64}$/);
    expect(digest).not.toContain(token);
    expect(hashGuestToken(token)).toBe(digest);
  });

  it('keeps a guest session for 7 days from the last visit', () => {
    const now = new Date('2026-12-08T10:00:00Z');

    expect(guestExpiry(now).getTime() - now.getTime()).toBe(GUEST_DAYS * 24 * 60 * 60 * 1000);
  });
});
