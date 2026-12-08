// A refresh token is random, not a JWT: it means nothing without its database
// row, so it can be cancelled.
import { createHash, randomBytes } from 'node:crypto';

export const REFRESH_LIFETIME_MS = 30 * 24 * 60 * 60 * 1000;
const TOKEN_BYTES = 32;

export const newRefreshToken = () =>
  randomBytes(TOKEN_BYTES).toString('base64url');

/** What is stored. A fast hash is enough for 256 random bits. */
export const hashRefreshToken = (token: string) =>
  createHash('sha256').update(token).digest('hex');

/** Reads `refreshToken` from an untrusted body; empty if it is not usable. */
export function readRefreshToken(body: unknown): string {
  const value = (body as { refreshToken?: unknown } | null | undefined)
    ?.refreshToken;
  return typeof value === 'string' && value.length <= 200 ? value : '';
}
