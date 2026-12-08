// Ported from Alembic revision 0002: video_transcripts, transcript_raw_payloads,
// transcript_segments and transcript_warnings.
import type { MigrationInterface, QueryRunner } from 'typeorm';

const UP = [
  `CREATE TABLE video_transcripts (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    video_id BIGINT UNSIGNED NOT NULL,
    extraction_id BIGINT UNSIGNED NOT NULL,
    language VARCHAR(35) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
    language_code VARCHAR(35) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
    source VARCHAR(30) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
    provider VARCHAR(40) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
    track_key VARCHAR(64) CHARACTER SET ascii COLLATE ascii_bin,
    source_transcript_id BIGINT UNSIGNED,
    \`role\` VARCHAR(12) CHARACTER SET ascii COLLATE ascii_general_ci GENERATED ALWAYS AS (IF(source_transcript_id IS NULL, 'original', 'translation')) STORED NOT NULL,
    parent_role VARCHAR(12) CHARACTER SET ascii COLLATE ascii_general_ci GENERATED ALWAYS AS (IF(source_transcript_id IS NULL, NULL, 'original')) STORED,
    version INTEGER UNSIGNED NOT NULL DEFAULT 1,
    lineage_key CHAR(64) CHARACTER SET ascii COLLATE ascii_general_ci GENERATED ALWAYS AS (SHA2(CONCAT_WS('|', video_id, language, source, provider, IFNULL(track_key,''), IFNULL(source_transcript_id,0)), 256)) STORED NOT NULL,
    status VARCHAR(20) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL DEFAULT 'completed',
    quality_rules_version SMALLINT UNSIGNED NOT NULL DEFAULT 1,
    detected_script VARCHAR(20) CHARACTER SET ascii COLLATE ascii_general_ci,
    script_ratio DECIMAL(4, 3),
    speech_ratio DECIMAL(4, 3),
    unique_ratio DECIMAL(4, 3),
    coverage_ratio DECIMAL(4, 3),
    encoding_label VARCHAR(25) CHARACTER SET ascii COLLATE ascii_general_ci,
    segment_count INTEGER UNSIGNED NOT NULL DEFAULT 0,
    content_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT ck_tr_origin CHECK ((source_transcript_id IS NULL AND source IN ('manual','asr','stt')) OR (source_transcript_id IS NOT NULL AND source IN ('human_translation','machine_translation'))),
    CONSTRAINT ck_tr_role CHECK (role IN ('original','translation')),
    CONSTRAINT ck_tr_status CHECK (status IN ('completed','failed','withdrawn')),
    CONSTRAINT ck_tr_ratios CHECK ((script_ratio IS NULL OR script_ratio BETWEEN 0 AND 1) AND (speech_ratio IS NULL OR speech_ratio BETWEEN 0 AND 1) AND (unique_ratio IS NULL OR unique_ratio BETWEEN 0 AND 1) AND (coverage_ratio IS NULL OR coverage_ratio BETWEEN 0 AND 1)),
    CONSTRAINT ck_tr_version CHECK (version >= 1),
    CONSTRAINT fk_tr_extraction FOREIGN KEY (extraction_id, video_id) REFERENCES transcript_extractions (id, video_id) ON DELETE RESTRICT,
    CONSTRAINT fk_tr_parent FOREIGN KEY (source_transcript_id, video_id, parent_role) REFERENCES video_transcripts (id, video_id, \`role\`) ON DELETE RESTRICT,
    CONSTRAINT fk_tr_video FOREIGN KEY (video_id) REFERENCES videos (id) ON DELETE RESTRICT,
    CONSTRAINT uk_tr_slot UNIQUE (id, video_id, language, \`role\`),
    CONSTRAINT uk_tr_role UNIQUE (id, video_id, \`role\`),
    CONSTRAINT uq_tr_lineage_version UNIQUE (lineage_key, version)
  ) DEFAULT CHARSET=utf8mb4 ENGINE=InnoDB COLLATE utf8mb4_0900_bin`,
  'CREATE INDEX ix_tr_video_status ON video_transcripts (video_id, status, language, `role`)',
  `CREATE TABLE transcript_raw_payloads (
    transcript_id BIGINT UNSIGNED NOT NULL,
    format VARCHAR(10) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
    compression VARCHAR(10) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
    payload_gz LONGBLOB,
    sha256 CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    uncompressed_bytes INTEGER UNSIGNED NOT NULL,
    compressed_bytes INTEGER UNSIGNED,
    purged_at DATETIME,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (transcript_id),
    CONSTRAINT ck_raw_state CHECK ((payload_gz IS NOT NULL AND purged_at IS NULL) OR (payload_gz IS NULL AND purged_at IS NOT NULL)),
    CONSTRAINT fk_raw_tr FOREIGN KEY (transcript_id) REFERENCES video_transcripts (id) ON DELETE CASCADE
  ) DEFAULT CHARSET=utf8mb4 ENGINE=InnoDB COLLATE utf8mb4_0900_bin`,
  `CREATE TABLE transcript_segments (
    transcript_id BIGINT UNSIGNED NOT NULL,
    sequence_no INTEGER UNSIGNED NOT NULL,
    start_ms INTEGER UNSIGNED NOT NULL,
    end_ms INTEGER UNSIGNED NOT NULL,
    text TEXT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_bin NOT NULL,
    PRIMARY KEY (transcript_id, sequence_no),
    CONSTRAINT ck_seg_time CHECK (end_ms >= start_ms),
    CONSTRAINT fk_seg_tr FOREIGN KEY (transcript_id) REFERENCES video_transcripts (id) ON DELETE CASCADE
  ) DEFAULT CHARSET=utf8mb4 ENGINE=InnoDB COLLATE utf8mb4_0900_bin`,
  'CREATE INDEX ix_seg_time ON transcript_segments (transcript_id, start_ms)',
  `CREATE TABLE transcript_warnings (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    transcript_id BIGINT UNSIGNED NOT NULL,
    code VARCHAR(50) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
    severity VARCHAR(10) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
    detail VARCHAR(500),
    data JSON,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT ck_warn_sev CHECK (severity IN ('info','warning')),
    CONSTRAINT fk_warn_tr FOREIGN KEY (transcript_id) REFERENCES video_transcripts (id) ON DELETE CASCADE,
    CONSTRAINT uq_warn UNIQUE (transcript_id, code)
  ) DEFAULT CHARSET=utf8mb4 ENGINE=InnoDB COLLATE utf8mb4_0900_bin`,
  'CREATE INDEX ix_warn_code ON transcript_warnings (code)',
];

const DOWN = [
  'DROP TABLE transcript_warnings',
  'DROP TABLE transcript_segments',
  'DROP TABLE transcript_raw_payloads',
  'DROP TABLE video_transcripts',
];

export class TranscriptsSegmentsWarningsPayloads1765000000002 implements MigrationInterface {
  name = 'TranscriptsSegmentsWarningsPayloads1765000000002';

  async up(queryRunner: QueryRunner): Promise<void> {
    for (const sql of UP) await queryRunner.query(sql);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    for (const sql of DOWN) await queryRunner.query(sql);
  }
}
