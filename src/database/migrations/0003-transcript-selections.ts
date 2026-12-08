// Ported from Alembic revision 0003: video_transcript_selections.
import type { MigrationInterface, QueryRunner } from 'typeorm';

const UP = [
  `CREATE TABLE video_transcript_selections (
    video_id BIGINT UNSIGNED NOT NULL,
    language VARCHAR(35) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
    \`role\` VARCHAR(12) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
    transcript_id BIGINT UNSIGNED NOT NULL,
    selected_by VARCHAR(10) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
    reason VARCHAR(200),
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (video_id, language, \`role\`),
    CONSTRAINT ck_sel_role CHECK (role IN ('original','translation')),
    CONSTRAINT ck_sel_by CHECK (selected_by IN ('policy','user','admin')),
    CONSTRAINT fk_sel_transcript FOREIGN KEY (transcript_id, video_id, language, \`role\`) REFERENCES video_transcripts (id, video_id, language, \`role\`) ON DELETE RESTRICT
  ) DEFAULT CHARSET=utf8mb4 ENGINE=InnoDB COLLATE utf8mb4_0900_bin`,
];

const DOWN = ['DROP TABLE video_transcript_selections'];

export class TranscriptSelections1765000000003 implements MigrationInterface {
  name = 'TranscriptSelections1765000000003';

  async up(queryRunner: QueryRunner): Promise<void> {
    for (const sql of UP) await queryRunner.query(sql);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    for (const sql of DOWN) await queryRunner.query(sql);
  }
}
