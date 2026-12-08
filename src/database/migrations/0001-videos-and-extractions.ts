// Ported from Alembic revision 0001: videos and transcript_extractions.
import type { MigrationInterface, QueryRunner } from 'typeorm';

const UP = [
  `CREATE TABLE videos (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    youtube_video_id CHAR(11) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    title VARCHAR(500),
    channel_name VARCHAR(255),
    channel_id VARCHAR(32),
    thumbnail_url VARCHAR(2048),
    duration_seconds INTEGER UNSIGNED,
    live_status VARCHAR(20) CHARACTER SET ascii COLLATE ascii_general_ci,
    youtube_language_hint VARCHAR(35) CHARACTER SET ascii COLLATE ascii_general_ci,
    published_at DATETIME,
    metadata_fetched_at DATETIME NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT uq_videos_youtube_id UNIQUE (youtube_video_id)
  ) DEFAULT CHARSET=utf8mb4 ENGINE=InnoDB COLLATE utf8mb4_0900_bin`,
  `CREATE TABLE transcript_extractions (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    video_id BIGINT UNSIGNED NOT NULL,
    video_request_id BIGINT UNSIGNED,
    status VARCHAR(20) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
    error_code VARCHAR(40) CHARACTER SET ascii COLLATE ascii_general_ci,
    error_message TEXT,
    spoken_language VARCHAR(35) CHARACTER SET ascii COLLATE ascii_general_ci,
    spoken_language_basis VARCHAR(40) CHARACTER SET ascii COLLATE ascii_general_ci,
    spoken_language_confidence VARCHAR(10) CHARACTER SET ascii COLLATE ascii_general_ci,
    language_evidence JSON,
    available_tracks JSON,
    rejected_tracks JSON,
    extractor_version VARCHAR(40) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
    retry_attempts SMALLINT UNSIGNED NOT NULL DEFAULT 0,
    started_at DATETIME(3),
    finished_at DATETIME(3),
    PRIMARY KEY (id),
    CONSTRAINT ck_ext_status CHECK (status IN ('running','completed','failed')),
    CONSTRAINT fk_ext_video FOREIGN KEY (video_id) REFERENCES videos (id) ON DELETE RESTRICT,
    CONSTRAINT uk_extraction_video UNIQUE (id, video_id)
  ) DEFAULT CHARSET=utf8mb4 ENGINE=InnoDB COLLATE utf8mb4_0900_bin`,
  'CREATE INDEX ix_ext_video_started ON transcript_extractions (video_id, started_at)',
];

const DOWN = [
  'DROP TABLE transcript_extractions',
  'DROP TABLE videos',
];

export class VideosAndExtractions1765000000001 implements MigrationInterface {
  name = 'VideosAndExtractions1765000000001';

  async up(queryRunner: QueryRunner): Promise<void> {
    for (const sql of UP) await queryRunner.query(sql);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    for (const sql of DOWN) await queryRunner.query(sql);
  }
}
