// The user's answer to "is this transcript correct?" on each transcript version.
// review_status is 'correct' or 'incorrect', or NULL until the user answers. 'incorrect' is set on the version
// withdrawn when the captions were fetched again; each video may be fetched again only once. reviewed_at is set
// with it, and the two are either both set or both NULL.
// Same schema change as the Alembic revision 0017 (db/python/migrations/versions/0017_transcript_review.py).
import type { MigrationInterface, QueryRunner } from 'typeorm';

const UP = [
  'ALTER TABLE video_transcripts ADD COLUMN review_status VARCHAR(10) CHARACTER SET ascii COLLATE ascii_general_ci NULL',
  'ALTER TABLE video_transcripts ADD COLUMN reviewed_at DATETIME(3) NULL',
  `ALTER TABLE video_transcripts ADD CONSTRAINT ck_tr_review
     CHECK (review_status IS NULL OR review_status IN ('correct', 'incorrect'))`,
  'ALTER TABLE video_transcripts ADD CONSTRAINT ck_tr_reviewed CHECK ((review_status IS NULL) = (reviewed_at IS NULL))',
];

const DOWN = [
  'ALTER TABLE video_transcripts DROP CHECK ck_tr_reviewed',
  'ALTER TABLE video_transcripts DROP CHECK ck_tr_review',
  'ALTER TABLE video_transcripts DROP COLUMN reviewed_at',
  'ALTER TABLE video_transcripts DROP COLUMN review_status',
];

export class TranscriptReview1765000000017 implements MigrationInterface {
  name = 'TranscriptReview1765000000017';

  async up(queryRunner: QueryRunner): Promise<void> {
    for (const sql of UP) await queryRunner.query(sql);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    for (const sql of DOWN) await queryRunner.query(sql);
  }
}
