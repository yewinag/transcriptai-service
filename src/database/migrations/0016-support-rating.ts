// Ported from Alembic revision 0016: customer satisfaction (thumbs up or down) on support_conversations.
import type { MigrationInterface, QueryRunner } from 'typeorm';

const UP = [
  'ALTER TABLE support_conversations ADD COLUMN satisfaction VARCHAR(20) CHARACTER SET ascii COLLATE ascii_general_ci NULL',
  'ALTER TABLE support_conversations ADD COLUMN rated_at DATETIME NULL',
  `ALTER TABLE support_conversations ADD CONSTRAINT ck_sc_satisfaction
     CHECK (satisfaction IS NULL OR satisfaction IN ('satisfied', 'dissatisfied'))`,
  'ALTER TABLE support_conversations ADD CONSTRAINT ck_sc_rating CHECK ((satisfaction IS NULL) = (rated_at IS NULL))',
];

const DOWN = [
  'ALTER TABLE support_conversations DROP CHECK ck_sc_rating',
  'ALTER TABLE support_conversations DROP CHECK ck_sc_satisfaction',
  'ALTER TABLE support_conversations DROP COLUMN rated_at',
  'ALTER TABLE support_conversations DROP COLUMN satisfaction',
];

export class SupportRating1765000000016 implements MigrationInterface {
  name = 'SupportRating1765000000016';

  async up(queryRunner: QueryRunner): Promise<void> {
    for (const sql of UP) await queryRunner.query(sql);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    for (const sql of DOWN) await queryRunner.query(sql);
  }
}
