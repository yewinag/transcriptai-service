import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';
import {
  PRIMARY_ID,
  READ_ONLY,
  char,
  datetime,
  ubigint,
} from '../../database/columns.js';

// One signed-in device. Deleting the row logs it out.
@Entity('refresh_tokens')
export class RefreshToken {
  @PrimaryGeneratedColumn(PRIMARY_ID)
  id!: string;

  @Column(ubigint('user_id'))
  userId!: string;

  // SHA-256 hex digest: the token itself is never stored.
  @Column(char('token_hash', 64))
  tokenHash!: string;

  @Column(datetime('expires_at'))
  expiresAt!: Date;

  @Column(datetime('created_at', READ_ONLY))
  createdAt!: Date;
}
