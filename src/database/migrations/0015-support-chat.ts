// Ported from Alembic revision 0015: support_conversations and support_messages.
import type { MigrationInterface, QueryRunner } from 'typeorm';

const UP = [
  `CREATE TABLE support_conversations (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id BIGINT UNSIGNED,
    guest_session_id BIGINT UNSIGNED,
    agent_conversation_id VARCHAR(100),
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    last_message_at DATETIME NOT NULL,
    ended_at DATETIME,
    PRIMARY KEY (id),
    CONSTRAINT fk_sc_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_sc_guest FOREIGN KEY (guest_session_id) REFERENCES guest_sessions (id) ON DELETE CASCADE
  ) DEFAULT CHARSET=utf8mb4 ENGINE=InnoDB COLLATE utf8mb4_0900_bin`,
  'CREATE INDEX ix_sc_user_created ON support_conversations (user_id, created_at)',
  'CREATE INDEX ix_sc_guest_created ON support_conversations (guest_session_id, created_at)',
  `CREATE TABLE support_messages (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    conversation_id BIGINT UNSIGNED NOT NULL,
    \`role\` VARCHAR(20) CHARACTER SET ascii COLLATE ascii_general_ci NOT NULL,
    content TEXT NOT NULL,
    sources JSON,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    CONSTRAINT ck_sm_role CHECK (role IN ('customer', 'agent')),
    CONSTRAINT fk_sm_conversation FOREIGN KEY (conversation_id) REFERENCES support_conversations (id) ON DELETE CASCADE
  ) DEFAULT CHARSET=utf8mb4 ENGINE=InnoDB COLLATE utf8mb4_0900_bin`,
  'CREATE INDEX ix_sm_conversation_id ON support_messages (conversation_id, id)',
];

const DOWN = [
  'DROP TABLE support_messages',
  'DROP TABLE support_conversations',
];

export class SupportChat1765000000015 implements MigrationInterface {
  name = 'SupportChat1765000000015';

  async up(queryRunner: QueryRunner): Promise<void> {
    for (const sql of UP) await queryRunner.query(sql);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    for (const sql of DOWN) await queryRunner.query(sql);
  }
}
