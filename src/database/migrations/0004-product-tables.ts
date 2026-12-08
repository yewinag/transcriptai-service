// Ported from Alembic revision 0004: guest_sessions, users, user_collections,
// video_requests, collection_items, video_ai_outputs, background_jobs, plus the
// two additive changes on transcript tables (fk_ext_request, uk_tr_video).
import type { MigrationInterface, QueryRunner } from 'typeorm';

const UP = [
  `CREATE TABLE guest_sessions (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    token_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL,
    last_seen_at DATETIME NOT NULL,
    expires_at DATETIME NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT ck_guest_token_hash CHECK (token_hash REGEXP '^[0-9a-f]{64}$'),
    CONSTRAINT ck_guest_expiry CHECK (expires_at >= last_seen_at),
    CONSTRAINT uq_guest_token_hash UNIQUE (token_hash)
  ) DEFAULT CHARSET=utf8mb4 ENGINE=InnoDB COLLATE utf8mb4_0900_bin`,
  'CREATE INDEX ix_guest_expires ON guest_sessions (expires_at)',
  `CREATE TABLE users (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    email VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255),
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT ck_users_email_normalized CHECK (email = LOWER(email) AND email <> ''),
    CONSTRAINT uq_users_email UNIQUE (email)
  ) DEFAULT CHARSET=utf8mb4 ENGINE=InnoDB COLLATE utf8mb4_0900_bin`,
  `CREATE TABLE user_collections (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id BIGINT UNSIGNED NOT NULL,
    name VARCHAR(150) NOT NULL,
    description TEXT,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT ck_uc_name CHECK (name <> ''),
    CONSTRAINT fk_uc_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
  ) DEFAULT CHARSET=utf8mb4 ENGINE=InnoDB COLLATE utf8mb4_0900_bin`,
  'CREATE INDEX ix_uc_user ON user_collections (user_id)',
  `CREATE TABLE video_requests (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    video_id BIGINT UNSIGNED NOT NULL,
    user_id BIGINT UNSIGNED,
    guest_session_id BIGINT UNSIGNED,
    submitted_url VARCHAR(2048) NOT NULL,
    status VARCHAR(20) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL DEFAULT 'pending',
    error_code VARCHAR(40) CHARACTER SET ascii COLLATE ascii_general_ci,
    error_message TEXT,
    active_owner_key VARCHAR(24) CHARACTER SET ascii COLLATE ascii_bin GENERATED ALWAYS AS (IF(status IN ('pending','processing'), IF(user_id IS NOT NULL, CONCAT('u', user_id), CONCAT('g', guest_session_id)), NULL)) VIRTUAL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    completed_at DATETIME,
    deleted_at DATETIME,
    PRIMARY KEY (id),
    CONSTRAINT ck_vr_status CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
    CONSTRAINT ck_vr_one_owner CHECK ((user_id IS NOT NULL AND guest_session_id IS NULL) OR (user_id IS NULL AND guest_session_id IS NOT NULL)),
    CONSTRAINT fk_vr_guest FOREIGN KEY (guest_session_id) REFERENCES guest_sessions (id) ON DELETE CASCADE,
    CONSTRAINT fk_vr_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_vr_video FOREIGN KEY (video_id) REFERENCES videos (id) ON DELETE RESTRICT,
    CONSTRAINT uq_vr_one_active_per_owner UNIQUE (active_owner_key),
    CONSTRAINT uk_vr_video UNIQUE (id, video_id)
  ) DEFAULT CHARSET=utf8mb4 ENGINE=InnoDB COLLATE utf8mb4_0900_bin`,
  'CREATE INDEX ix_vr_guest_created ON video_requests (guest_session_id, created_at)',
  'CREATE INDEX ix_vr_guest_video ON video_requests (guest_session_id, video_id)',
  'CREATE INDEX ix_vr_user_created ON video_requests (user_id, created_at)',
  'CREATE INDEX ix_vr_user_video ON video_requests (user_id, video_id)',
  'CREATE INDEX ix_vr_video ON video_requests (video_id)',
  `CREATE TABLE collection_items (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    collection_id BIGINT UNSIGNED NOT NULL,
    video_id BIGINT UNSIGNED NOT NULL,
    saved_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT fk_ci_collection FOREIGN KEY (collection_id) REFERENCES user_collections (id) ON DELETE CASCADE,
    CONSTRAINT fk_ci_video FOREIGN KEY (video_id) REFERENCES videos (id) ON DELETE RESTRICT,
    CONSTRAINT uq_ci_collection_video UNIQUE (collection_id, video_id)
  ) DEFAULT CHARSET=utf8mb4 ENGINE=InnoDB COLLATE utf8mb4_0900_bin`,
  'CREATE INDEX ix_ci_video ON collection_items (video_id)',
  `CREATE TABLE video_ai_outputs (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    request_id BIGINT UNSIGNED NOT NULL,
    video_id BIGINT UNSIGNED NOT NULL,
    transcript_id BIGINT UNSIGNED NOT NULL,
    output_type VARCHAR(40) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
    language VARCHAR(35) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
    generation_no INTEGER UNSIGNED NOT NULL,
    content JSON,
    status VARCHAR(20) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL DEFAULT 'pending',
    model_name VARCHAR(100),
    error_message TEXT,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    completed_at DATETIME,
    PRIMARY KEY (id),
    CONSTRAINT ck_ai_type CHECK (output_type IN ('summary', 'key_insights', 'structured_notes', 'clean_transcript')),
    CONSTRAINT ck_ai_completed_has_content CHECK (status <> 'completed' OR content IS NOT NULL),
    CONSTRAINT ck_ai_status CHECK (status IN ('pending', 'processing', 'completed', 'failed')),
    CONSTRAINT ck_ai_generation CHECK (generation_no >= 1),
    CONSTRAINT fk_ai_request FOREIGN KEY (request_id, video_id) REFERENCES video_requests (id, video_id) ON DELETE CASCADE,
    CONSTRAINT fk_ai_transcript FOREIGN KEY (transcript_id, video_id) REFERENCES video_transcripts (id, video_id) ON DELETE RESTRICT,
    CONSTRAINT uq_ai_generation UNIQUE (request_id, transcript_id, output_type, language, generation_no)
  ) DEFAULT CHARSET=utf8mb4 ENGINE=InnoDB COLLATE utf8mb4_0900_bin`,
  'CREATE INDEX ix_ai_lookup ON video_ai_outputs (request_id, output_type, language)',
  `CREATE TABLE background_jobs (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    request_id BIGINT UNSIGNED NOT NULL,
    ai_output_id BIGINT UNSIGNED,
    job_type VARCHAR(50) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
    status VARCHAR(20) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL DEFAULT 'pending',
    attempts INTEGER UNSIGNED NOT NULL DEFAULT 0,
    max_attempts INTEGER UNSIGNED NOT NULL DEFAULT 3,
    payload JSON,
    last_error TEXT,
    available_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    started_at DATETIME,
    completed_at DATETIME,
    lease_token VARCHAR(32) CHARACTER SET ascii COLLATE ascii_bin,
    lease_expires_at DATETIME,
    active_job_key VARCHAR(100) CHARACTER SET ascii COLLATE ascii_bin GENERATED ALWAYS AS (IF(status IN ('pending','processing'), CONCAT(request_id, ':', job_type, ':', IFNULL(ai_output_id, 0)), NULL)) VIRTUAL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT ck_job_ai_output_link CHECK ((job_type IN ('extract_metadata', 'extract_transcript') AND ai_output_id IS NULL) OR (job_type IN ('generate_summary', 'generate_insights', 'generate_notes') AND ai_output_id IS NOT NULL)),
    CONSTRAINT ck_job_type CHECK (job_type IN ('extract_metadata', 'extract_transcript', 'generate_summary', 'generate_insights', 'generate_notes')),
    CONSTRAINT ck_job_status CHECK (status IN ('pending', 'processing', 'completed', 'failed', 'cancelled')),
    CONSTRAINT ck_job_attempts CHECK (max_attempts >= 1 AND attempts <= max_attempts),
    CONSTRAINT ck_job_lease CHECK ((status = 'processing' AND lease_token IS NOT NULL AND lease_expires_at IS NOT NULL) OR (status <> 'processing' AND lease_token IS NULL AND lease_expires_at IS NULL)),
    CONSTRAINT fk_job_ai_output FOREIGN KEY (ai_output_id) REFERENCES video_ai_outputs (id) ON DELETE CASCADE,
    CONSTRAINT fk_job_request FOREIGN KEY (request_id) REFERENCES video_requests (id) ON DELETE CASCADE,
    CONSTRAINT uq_job_no_duplicate_active UNIQUE (active_job_key)
  ) DEFAULT CHARSET=utf8mb4 ENGINE=InnoDB COLLATE utf8mb4_0900_bin`,
  'CREATE INDEX ix_job_ai_output ON background_jobs (ai_output_id)',
  'CREATE INDEX ix_job_lease ON background_jobs (status, lease_expires_at)',
  'CREATE INDEX ix_job_pick ON background_jobs (status, available_at)',
  'CREATE INDEX ix_job_request ON background_jobs (request_id)',
  'ALTER TABLE transcript_extractions ADD CONSTRAINT fk_ext_request FOREIGN KEY (video_request_id) REFERENCES video_requests (id) ON DELETE SET NULL',
  'ALTER TABLE video_transcripts ADD CONSTRAINT uk_tr_video UNIQUE (id, video_id)',
];

// Dropping a table drops its indexes. The foreign key on transcript_extractions
// needs its index dropped first (MySQL creates one for it), so the constraint goes first.
const DOWN = [
  'ALTER TABLE transcript_extractions DROP FOREIGN KEY fk_ext_request',
  'ALTER TABLE transcript_extractions DROP INDEX fk_ext_request',
  'DROP TABLE background_jobs',
  'DROP TABLE video_ai_outputs',
  'DROP TABLE collection_items',
  'DROP TABLE video_requests',
  'DROP TABLE user_collections',
  'DROP TABLE users',
  'DROP TABLE guest_sessions',
  'ALTER TABLE video_transcripts DROP INDEX uk_tr_video',
];

export class ProductTables1765000000004 implements MigrationInterface {
  name = 'ProductTables1765000000004';

  async up(queryRunner: QueryRunner): Promise<void> {
    for (const sql of UP) await queryRunner.query(sql);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    for (const sql of DOWN) await queryRunner.query(sql);
  }
}
