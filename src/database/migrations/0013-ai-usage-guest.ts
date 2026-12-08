// Ported from Alembic revision 0013: ai_usage_logs.guest_session_id.
import type { MigrationInterface, QueryRunner } from 'typeorm';

const UP = [
  'ALTER TABLE ai_usage_logs ADD COLUMN guest_session_id BIGINT UNSIGNED',
  'CREATE INDEX ix_aul_guest_created ON ai_usage_logs (guest_session_id, created_at)',
  'ALTER TABLE ai_usage_logs ADD CONSTRAINT fk_aul_guest FOREIGN KEY (guest_session_id) REFERENCES guest_sessions (id) ON DELETE SET NULL',
];

// The foreign key uses the index, so it goes first.
const DOWN = [
  'ALTER TABLE ai_usage_logs DROP FOREIGN KEY fk_aul_guest',
  'ALTER TABLE ai_usage_logs DROP INDEX ix_aul_guest_created',
  'ALTER TABLE ai_usage_logs DROP COLUMN guest_session_id',
];

export class AiUsageGuest1765000000013 implements MigrationInterface {
  name = 'AiUsageGuest1765000000013';

  async up(queryRunner: QueryRunner): Promise<void> {
    for (const sql of UP) await queryRunner.query(sql);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    for (const sql of DOWN) await queryRunner.query(sql);
  }
}
