// Ported from Alembic revision 0012: users.plan_expires_at.
import type { MigrationInterface, QueryRunner } from 'typeorm';

export class PlanExpiry1765000000012 implements MigrationInterface {
  name = 'PlanExpiry1765000000012';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      'ALTER TABLE users ADD COLUMN plan_expires_at DATETIME',
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE users DROP COLUMN plan_expires_at');
  }
}
