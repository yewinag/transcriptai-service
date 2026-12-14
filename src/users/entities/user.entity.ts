import {
  Column,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  type Relation,
} from 'typeorm';
import type { Plan } from '../functions/plan-rules.js';
import { UserCollection } from '../../collections/entities/user-collection.entity.js';
import {
  PRIMARY_ID,
  READ_ONLY,
  datetime,
  varchar,
} from '../../database/columns.js';
import { VideoRequest } from '../../videos/entities/video-request.entity.js';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn(PRIMARY_ID)
  id!: string;

  // Must be stored in lower case (CHECK ck_users_email_normalized).
  @Column(varchar('email', 255))
  email!: string;

  @Column(varchar('password_hash', 255, { nullable: true, select: false }))
  passwordHash!: string | null;

  // Display name: a random ninja name at registration (migration 0005).
  @Column(varchar('name', 50, { nullable: true }))
  name!: string | null;

  // How the account signs in (CHECK ck_users_provider).
  @Column(varchar('provider', 20, { default: 'email' }))
  provider!: 'email' | 'google';

  // MySQL has no boolean: the column is TINYINT 0 or 1.
  @Column({
    name: 'email_verified',
    type: 'tinyint',
    default: 0,
    transformer: {
      to: (value: boolean | undefined) => value,
      from: (value: number) => Boolean(value),
    },
  })
  emailVerified!: boolean;

  @Column(datetime('last_login_at', { nullable: true }))
  lastLoginAt!: Date | null;

  @Column(datetime('created_at', READ_ONLY))
  createdAt!: Date;

  @Column(datetime('updated_at', READ_ONLY))
  updatedAt!: Date;

  // Set by the admin:create script (migration 0010): 'user' or 'admin' (super admin).
  // The app never writes it, so MySQL's default 'user' applies to new accounts.
  @Column(varchar('role', 10, { insert: false }))
  role!: 'user' | 'admin';

  // Free or a Pro plan, set by a super admin (migrations 0011, 0019). MySQL default 'free' applies to new accounts.
  @Column(varchar('plan', 20, { insert: false }))
  plan!: Plan;

  // When the Pro period ends (migration 0012). Null for Free accounts.
  @Column(datetime('plan_expires_at', { nullable: true }))
  planExpiresAt!: Date | null;

  @OneToMany(() => VideoRequest, (request) => request.user)
  requests?: Relation<VideoRequest>[];

  @OneToMany(() => UserCollection, (collection) => collection.user)
  collections?: Relation<UserCollection>[];
}
