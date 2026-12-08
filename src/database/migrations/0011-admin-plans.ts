// Ported from Alembic revision 0011: replaces the admin slot with users.plan and
// adds the user_plan_changes history table.
import type { MigrationInterface, QueryRunner } from 'typeorm';

const UP = [
  'ALTER TABLE users DROP INDEX uq_users_one_admin',
  'ALTER TABLE users DROP COLUMN admin_slot',
  "ALTER TABLE users ADD COLUMN plan VARCHAR(10) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL DEFAULT 'free'",
  "ALTER TABLE users ADD CONSTRAINT ck_users_plan CHECK (plan IN ('free', 'pro'))",
  `CREATE TABLE user_plan_changes (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id BIGINT UNSIGNED NOT NULL,
    changed_by_user_id BIGINT UNSIGNED,
    old_plan VARCHAR(10) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
    new_plan VARCHAR(10) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
    note VARCHAR(255),
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT ck_upc_plans CHECK (old_plan IN ('free', 'pro') AND new_plan IN ('free', 'pro') AND old_plan <> new_plan),
    CONSTRAINT fk_upc_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_upc_admin FOREIGN KEY (changed_by_user_id) REFERENCES users (id) ON DELETE SET NULL
  ) DEFAULT CHARSET=utf8mb4 ENGINE=InnoDB COLLATE utf8mb4_0900_bin`,
  'CREATE INDEX ix_upc_user_created ON user_plan_changes (user_id, created_at)',
];

const DOWN = [
  'DROP TABLE user_plan_changes',
  'ALTER TABLE users DROP CONSTRAINT ck_users_plan',
  'ALTER TABLE users DROP COLUMN plan',
  "ALTER TABLE users ADD COLUMN admin_slot TINYINT UNSIGNED GENERATED ALWAYS AS (IF(role = 'admin', 1, NULL)) VIRTUAL",
  'ALTER TABLE users ADD CONSTRAINT uq_users_one_admin UNIQUE (admin_slot)',
];

export class AdminPlans1765000000011 implements MigrationInterface {
  name = 'AdminPlans1765000000011';

  async up(queryRunner: QueryRunner): Promise<void> {
    for (const sql of UP) await queryRunner.query(sql);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    for (const sql of DOWN) await queryRunner.query(sql);
  }
}
