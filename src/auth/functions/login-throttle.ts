// Slows password guessing. Counted per email, because every request arrives
// from the frontend's server. Kept in memory: a restart clears it.
import { HttpException, HttpStatus } from '@nestjs/common';

export const MAX_FAILURES = 5;
export const WINDOW_MS = 15 * 60 * 1000;

export class LoginThrottle {
  private readonly failures = new Map<
    string,
    { count: number; since: number }
  >();

  /** Counts one attempt, or refuses it. Call clear() after a success. */
  attempt(email: string, now = Date.now()): void {
    this.dropExpired(now);
    const entry = this.failures.get(email) ?? { count: 0, since: now };
    if (entry.count >= MAX_FAILURES) {
      throw new HttpException(
        'Too many attempts. Please try again in 15 minutes.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    // Counted before the password is checked, so parallel guesses count too.
    this.failures.set(email, { ...entry, count: entry.count + 1 });
  }

  clear(email: string): void {
    this.failures.delete(email);
  }

  private dropExpired(now: number): void {
    for (const [email, { since }] of this.failures) {
      if (now - since >= WINDOW_MS) this.failures.delete(email);
    }
  }
}
