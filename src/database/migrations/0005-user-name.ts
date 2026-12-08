// Ported from Alembic revision 0005: users.name.
import type { MigrationInterface, QueryRunner } from 'typeorm';

export class UserName1765000000005 implements MigrationInterface {
  name = 'UserName1765000000005';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE users ADD COLUMN name VARCHAR(50)');
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('ALTER TABLE users DROP COLUMN name');
  }
}
