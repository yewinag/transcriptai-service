import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { guestExpiry, hashGuestToken } from './functions/guest-token.js';

@Injectable()
export class GuestSessionsRepository {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  /**
   * Finds the guest session for this browser token, or starts one, and extends
   * it for another GUEST_DAYS. Returns the guest session id. The token itself
   * is not stored, only its digest.
   */
  async touch(token: string, now = new Date()): Promise<string> {
    return this.dataSource.transaction(async (manager) => {
      await manager.query(
        'INSERT INTO guest_sessions (token_hash, last_seen_at, expires_at) VALUES (?, ?, ?) ' +
          'ON DUPLICATE KEY UPDATE last_seen_at = VALUES(last_seen_at), ' +
          'expires_at = VALUES(expires_at), id = LAST_INSERT_ID(id)',
        [hashGuestToken(token), now, guestExpiry(now)],
      );
      const [{ id }] = (await manager.query('SELECT LAST_INSERT_ID() AS id')) as { id: number | string }[];
      return String(id);
    });
  }
}
