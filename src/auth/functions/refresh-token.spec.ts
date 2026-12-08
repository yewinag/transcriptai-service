import {
  hashRefreshToken,
  newRefreshToken,
  readRefreshToken,
} from './refresh-token.js';

describe('refresh tokens', () => {
  it('are random and stored only as a 64 character hash', () => {
    const token = newRefreshToken();

    expect(token).not.toBe(newRefreshToken());
    expect(hashRefreshToken(token)).toMatch(/^[0-9a-f]{64}$/);
    expect(hashRefreshToken(token)).not.toContain(token);
  });

  it.each([
    undefined,
    {},
    { refreshToken: 5 },
    { refreshToken: ['a'] },
    { refreshToken: 'x'.repeat(201) },
  ])('reads nothing from %j', (body) => {
    expect(readRefreshToken(body)).toBe('');
  });
});
