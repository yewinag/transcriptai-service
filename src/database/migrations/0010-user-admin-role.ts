// Ported from Alembic revision 0010: users.role with its admin-uniqueness slot.
import type { MigrationInterface, QueryRunner } from 'typeorm';

const UP = [
  "ALTER TABLE users ADD COLUMN `role` VARCHAR(10) NOT NULL DEFAULT 'user'",
  "ALTER TABLE users ADD CONSTRAINT ck_users_role CHECK (role IN ('user', 'admin'))",
  "ALTER TABLE users ADD COLUMN admin_slot TINYINT UNSIGNED GENERATED ALWAYS AS (IF(role = 'admin', 1, NULL)) VIRTUAL",
  'ALTER TABLE users ADD CONSTRAINT uq_users_one_admin UNIQUE (admin_slot)',
];

const DOWN = [
  'ALTER TABLE users DROP INDEX uq_users_one_admin',
  'ALTER TABLE users DROP COLUMN admin_slot',
  'ALTER TABLE users DROP CONSTRAINT ck_users_role',
  'ALTER TABLE users DROP COLUMN `role`',
];

export class UserAdminRole1765000000010 implements MigrationInterface {
  name = 'UserAdminRole1765000000010';

  async up(queryRunner: QueryRunner): Promise<void> {
    for (const sql of UP) await queryRunner.query(sql);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    for (const sql of DOWN) await queryRunner.query(sql);
  }
}
