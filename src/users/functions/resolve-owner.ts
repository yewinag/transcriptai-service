import { BadRequestException } from '@nestjs/common';
import { isGuestToken } from './guest-token.js';

/** Who a record belongs to: exactly one of the two is set. */
export interface Owner {
  userId: string | null;
  guestSessionId: string | null;
}

/** The part of GuestSessionsRepository that owner resolution needs. */
export interface GuestSessionLookup {
  touch(token: string): Promise<string>;
}

/**
 * A signed-in user owns the record. Otherwise the guest's browser session does,
 * and the session is extended for another week. With neither, the request is refused.
 */
export async function resolveOwner(
  guests: GuestSessionLookup,
  userId?: string,
  guestToken?: string,
): Promise<Owner> {
  if (userId) return { userId, guestSessionId: null };
  if (!isGuestToken(guestToken)) {
    throw new BadRequestException('A guest session is required.');
  }
  return { userId: null, guestSessionId: await guests.touch(guestToken) };
}
