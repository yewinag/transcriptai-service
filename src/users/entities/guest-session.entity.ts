import {
  Column,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  type Relation,
} from 'typeorm';
import {
  PRIMARY_ID,
  READ_ONLY,
  char,
  datetime,
} from '../../database/columns.js';
import { VideoRequest } from '../../videos/entities/video-request.entity.js';

@Entity('guest_sessions')
export class GuestSession {
  @PrimaryGeneratedColumn(PRIMARY_ID)
  id!: string;

  // SHA-256 hex digest of the cookie token, never the raw token.
  @Column(char('token_hash', 64))
  tokenHash!: string;

  @Column(datetime('last_seen_at'))
  lastSeenAt!: Date;

  @Column(datetime('expires_at'))
  expiresAt!: Date;

  @Column(datetime('created_at', READ_ONLY))
  createdAt!: Date;

  @OneToMany(() => VideoRequest, (request) => request.guestSession)
  requests?: Relation<VideoRequest>[];
}
