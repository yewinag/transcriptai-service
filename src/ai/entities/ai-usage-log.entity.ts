import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';
import {
  PRIMARY_ID,
  READ_ONLY,
  datetime,
  ubigint,
  uint,
  varchar,
} from '../../database/columns.js';

// One request sent to the paid AI provider. The daily limit counts these.
@Entity('ai_usage_logs')
export class AiUsageLog {
  @PrimaryGeneratedColumn(PRIMARY_ID)
  id!: string;

  @Column(ubigint('user_id', { nullable: true }))
  userId!: string | null;

  @Column(ubigint('video_id', { nullable: true }))
  videoId!: string | null;

  // Set for guests (migration 0013): the browser's guest session.
  @Column(ubigint('guest_session_id', { nullable: true }))
  guestSessionId!: string | null;

  @Column(varchar('feature', 40))
  feature!: string;

  @Column(varchar('output_language', 35))
  outputLanguage!: string;

  @Column(varchar('provider', 100))
  provider!: string;

  @Column(varchar('model', 100))
  model!: string;

  @Column(varchar('status', 20, { default: 'started' }))
  status!: 'started' | 'succeeded' | 'failed';

  @Column(varchar('error_code', 40, { nullable: true }))
  errorCode!: string | null;

  @Column(uint('input_tokens', { nullable: true }))
  inputTokens!: number | null;

  @Column(uint('output_tokens', { nullable: true }))
  outputTokens!: number | null;

  @Column(uint('duration_ms', { nullable: true }))
  durationMs!: number | null;

  @Column(datetime('created_at', READ_ONLY))
  createdAt!: Date;
}
