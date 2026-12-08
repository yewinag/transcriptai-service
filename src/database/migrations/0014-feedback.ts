// Ported from Alembic revision 0014: feedback.
import type { MigrationInterface, QueryRunner } from 'typeorm';

const UP = [
  `CREATE TABLE feedback (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id BIGINT UNSIGNED,
    guest_session_id BIGINT UNSIGNED,
    page VARCHAR(20) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
    youtube_video_id VARCHAR(20) CHARACTER SET ascii COLLATE ascii_bin,
    rating TINYINT UNSIGNED NOT NULL,
    title VARCHAR(120) NOT NULL,
    description TEXT NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT ck_feedback_page CHECK (page IN ('contact', 'result')),
    CONSTRAINT ck_feedback_rating CHECK (rating BETWEEN 1 AND 5),
    CONSTRAINT ck_feedback_description_length CHECK (CHAR_LENGTH(description) <= 2000),
    CONSTRAINT fk_feedback_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL,
    CONSTRAINT fk_feedback_guest FOREIGN KEY (guest_session_id) REFERENCES guest_sessions (id) ON DELETE SET NULL
  ) DEFAULT CHARSET=utf8mb4 ENGINE=InnoDB COLLATE utf8mb4_0900_bin`,
  'CREATE INDEX ix_feedback_created ON feedback (created_at)',
  'CREATE INDEX ix_feedback_user_created ON feedback (user_id, created_at)',
  'CREATE INDEX ix_feedback_guest_created ON feedback (guest_session_id, created_at)',
];

const DOWN = ['DROP TABLE feedback'];

export class Feedback1765000000014 implements MigrationInterface {
  name = 'Feedback1765000000014';

  async up(queryRunner: QueryRunner): Promise<void> {
    for (const sql of UP) await queryRunner.query(sql);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    for (const sql of DOWN) await queryRunner.query(sql);
  }
}
