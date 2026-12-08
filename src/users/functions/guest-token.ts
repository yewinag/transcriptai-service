// A guest is a browser with no account. The website keeps a random token in a cookie and sends it to the API in the
// x-guest-session header. The API stores only a SHA-256 digest of it (guest_sessions.token_hash).
import { createHash } from 'node:crypto';

/** 32 random bytes, base64url without padding: always 43 characters. */
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

/** A guest session lasts this long without a visit (docs/subscription-plans.md, guest history rule). */
export const GUEST_DAYS = 7;

const DAY_MS = 24 * 60 * 60 * 1000;

export const isGuestToken = (value: unknown): value is string =>
  typeof value === 'string' && TOKEN_PATTERN.test(value);

export const hashGuestToken = (token: string): string =>
  createHash('sha256').update(token).digest('hex');

/** When a guest session seen at `now` expires if it is not visited again. */
export const guestExpiry = (now: Date): Date =>
  new Date(now.getTime() + GUEST_DAYS * DAY_MS);
