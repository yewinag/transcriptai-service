// Ported from Alembic revision 0008: ai_usage_logs.
import type { MigrationInterface, QueryRunner } from 'typeorm';

const UP = [
  `CREATE TABLE ai_usage_logs (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id BIGINT UNSIGNED,
    video_id BIGINT UNSIGNED,
    feature VARCHAR(40) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
    output_language VARCHAR(35) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
    provider VARCHAR(100) NOT NULL,
    model VARCHAR(100) NOT NULL,
    status VARCHAR(20) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL DEFAULT 'started',
    error_code VARCHAR(40) CHARACTER SET ascii COLLATE ascii_general_ci,
    input_tokens INTEGER UNSIGNED,
    output_tokens INTEGER UNSIGNED,
    duration_ms INTEGER UNSIGNED,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT ck_aul_status CHECK (status IN ('started', 'succeeded', 'failed')),
    CONSTRAINT fk_aul_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL,
    CONSTRAINT fk_aul_video FOREIGN KEY (video_id) REFERENCES videos (id) ON DELETE SET NULL
  ) DEFAULT CHARSET=utf8mb4 ENGINE=InnoDB COLLATE utf8mb4_0900_bin`,
  'CREATE INDEX ix_aul_created ON ai_usage_logs (created_at)',
  'CREATE INDEX ix_aul_user_created ON ai_usage_logs (user_id, created_at)',
  'CREATE INDEX ix_aul_video ON ai_usage_logs (video_id)',
];

const DOWN = ['DROP TABLE ai_usage_logs'];

export class AiUsageLogs1765000000008 implements MigrationInterface {
  name = 'AiUsageLogs1765000000008';

  async up(queryRunner: QueryRunner): Promise<void> {
    for (const sql of UP) await queryRunner.query(sql);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    for (const sql of DOWN) await queryRunner.query(sql);
  }
}
