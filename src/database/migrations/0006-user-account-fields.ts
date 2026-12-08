// Ported from Alembic revision 0006: users.provider, email_verified, last_login_at.
import type { MigrationInterface, QueryRunner } from 'typeorm';

const UP = [
  "ALTER TABLE users ADD COLUMN provider VARCHAR(20) NOT NULL DEFAULT 'email'",
  'ALTER TABLE users ADD COLUMN email_verified BOOL NOT NULL DEFAULT 0',
  'ALTER TABLE users ADD COLUMN last_login_at DATETIME',
  "ALTER TABLE users ADD CONSTRAINT ck_users_provider CHECK (provider IN ('email', 'google'))",
];

const DOWN = [
  'ALTER TABLE users DROP CONSTRAINT ck_users_provider',
  'ALTER TABLE users DROP COLUMN last_login_at',
  'ALTER TABLE users DROP COLUMN email_verified',
  'ALTER TABLE users DROP COLUMN provider',
];

export class UserAccountFields1765000000006 implements MigrationInterface {
  name = 'UserAccountFields1765000000006';

  async up(queryRunner: QueryRunner): Promise<void> {
    for (const sql of UP) await queryRunner.query(sql);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    for (const sql of DOWN) await queryRunner.query(sql);
  }
}
