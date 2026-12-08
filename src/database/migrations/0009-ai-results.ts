// Ported from Alembic revision 0009: ai_results.
import type { MigrationInterface, QueryRunner } from 'typeorm';

const UP = [
  `CREATE TABLE ai_results (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    video_id BIGINT UNSIGNED NOT NULL,
    transcript_id BIGINT UNSIGNED NOT NULL,
    output_type VARCHAR(40) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
    language VARCHAR(35) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
    content JSON NOT NULL,
    provider VARCHAR(100) NOT NULL,
    model VARCHAR(100) NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT ck_air_type CHECK (output_type IN ('summary', 'key_insights', 'structured_notes', 'clean_transcript')),
    CONSTRAINT fk_air_transcript FOREIGN KEY (transcript_id, video_id) REFERENCES video_transcripts (id, video_id) ON DELETE RESTRICT,
    CONSTRAINT uq_air_result UNIQUE (transcript_id, output_type, language)
  ) DEFAULT CHARSET=utf8mb4 ENGINE=InnoDB COLLATE utf8mb4_0900_bin`,
  'CREATE INDEX ix_air_transcript ON ai_results (transcript_id, video_id)',
];

const DOWN = ['DROP TABLE ai_results'];

export class AiResults1765000000009 implements MigrationInterface {
  name = 'AiResults1765000000009';

  async up(queryRunner: QueryRunner): Promise<void> {
    for (const sql of UP) await queryRunner.query(sql);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    for (const sql of DOWN) await queryRunner.query(sql);
  }
}
