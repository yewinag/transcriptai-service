// Splits the single 'pro' plan into 'pro_monthly' and 'pro_yearly'.
// Existing 'pro' rows were 30-day periods, so they become 'pro_monthly' and keep their end dates.
import type { MigrationInterface, QueryRunner } from 'typeorm';

const COLUMN_UP = (length: number) =>
  `VARCHAR(${length}) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL`;

const UP = [
  'ALTER TABLE users DROP CHECK ck_users_plan',
  'ALTER TABLE user_plan_changes DROP CHECK ck_upc_plans',
  `ALTER TABLE users MODIFY COLUMN plan ${COLUMN_UP(20)} DEFAULT 'free'`,
  `ALTER TABLE user_plan_changes MODIFY COLUMN old_plan ${COLUMN_UP(20)}`,
  `ALTER TABLE user_plan_changes MODIFY COLUMN new_plan ${COLUMN_UP(20)}`,
  "UPDATE users SET plan = 'pro_monthly' WHERE plan = 'pro'",
  "UPDATE user_plan_changes SET old_plan = 'pro_monthly' WHERE old_plan = 'pro'",
  "UPDATE user_plan_changes SET new_plan = 'pro_monthly' WHERE new_plan = 'pro'",
  `ALTER TABLE users ADD CONSTRAINT ck_users_plan CHECK (plan IN ('free', 'pro_monthly', 'pro_yearly'))`,
  `ALTER TABLE user_plan_changes ADD CONSTRAINT ck_upc_plans CHECK (
    old_plan IN ('free', 'pro_monthly', 'pro_yearly') AND new_plan IN ('free', 'pro_monthly', 'pro_yearly')
    AND old_plan <> new_plan)`,
];

// Going back merges both Pro plans into 'pro'. A history row that changed only
// between monthly and yearly would become pro -> pro, which the old rule forbids,
// so those rows are removed.
const DOWN = [
  'ALTER TABLE users DROP CHECK ck_users_plan',
  'ALTER TABLE user_plan_changes DROP CHECK ck_upc_plans',
  "UPDATE users SET plan = 'pro' WHERE plan IN ('pro_monthly', 'pro_yearly')",
  "DELETE FROM user_plan_changes WHERE old_plan IN ('pro_monthly', 'pro_yearly') AND new_plan IN ('pro_monthly', 'pro_yearly')",
  "UPDATE user_plan_changes SET old_plan = 'pro' WHERE old_plan IN ('pro_monthly', 'pro_yearly')",
  "UPDATE user_plan_changes SET new_plan = 'pro' WHERE new_plan IN ('pro_monthly', 'pro_yearly')",
  `ALTER TABLE users MODIFY COLUMN plan ${COLUMN_UP(10)} DEFAULT 'free'`,
  `ALTER TABLE user_plan_changes MODIFY COLUMN old_plan ${COLUMN_UP(10)}`,
  `ALTER TABLE user_plan_changes MODIFY COLUMN new_plan ${COLUMN_UP(10)}`,
  `ALTER TABLE users ADD CONSTRAINT ck_users_plan CHECK (plan IN ('free', 'pro'))`,
  `ALTER TABLE user_plan_changes ADD CONSTRAINT ck_upc_plans CHECK (
    old_plan IN ('free', 'pro') AND new_plan IN ('free', 'pro') AND old_plan <> new_plan)`,
];

export class ProMonthlyYearly1765000000019 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    for (const sql of UP) {
      await queryRunner.query(sql);
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    for (const sql of DOWN) {
      await queryRunner.query(sql);
    }
  }
}
