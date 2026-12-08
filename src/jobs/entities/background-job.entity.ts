import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  type Relation,
} from 'typeorm';
import { VideoAiOutput } from '../../ai/entities/video-ai-output.entity.js';
import {
  PRIMARY_ID,
  READ_ONLY,
  datetime,
  ubigint,
  uint,
  varchar,
} from '../../database/columns.js';
import { VideoRequest } from '../../videos/entities/video-request.entity.js';

export type JobType =
  | 'extract_metadata'
  | 'extract_transcript'
  | 'generate_summary'
  | 'generate_insights'
  | 'generate_notes';
export type JobStatus =
  'pending' | 'processing' | 'completed' | 'failed' | 'cancelled';

// leaseToken and leaseExpiresAt are set exactly while status is 'processing'.
@Entity('background_jobs')
export class BackgroundJob {
  @PrimaryGeneratedColumn(PRIMARY_ID)
  id!: string;

  @Column(ubigint('request_id'))
  requestId!: string;

  // Set for generate_* jobs only.
  @Column(ubigint('ai_output_id', { nullable: true }))
  aiOutputId!: string | null;

  @Column(varchar('job_type', 50))
  jobType!: JobType;

  @Column(varchar('status', 20, { default: 'pending' }))
  status!: JobStatus;

  @Column(uint('attempts', { default: 0 }))
  attempts!: number;

  @Column(uint('max_attempts', { default: 3 }))
  maxAttempts!: number;

  @Column({ name: 'payload', type: 'json', nullable: true })
  payload!: unknown;

  @Column({ name: 'last_error', type: 'text', nullable: true })
  lastError!: string | null;

  @Column(datetime('available_at', { default: () => 'CURRENT_TIMESTAMP' }))
  availableAt!: Date;

  @Column(datetime('started_at', { nullable: true }))
  startedAt!: Date | null;

  @Column(datetime('completed_at', { nullable: true }))
  completedAt!: Date | null;

  @Column(varchar('lease_token', 32, { nullable: true }))
  leaseToken!: string | null;

  @Column(datetime('lease_expires_at', { nullable: true }))
  leaseExpiresAt!: Date | null;

  // Generated: blocks duplicate pending/processing jobs.
  @Column(varchar('active_job_key', 100, { nullable: true, ...READ_ONLY }))
  activeJobKey!: string | null;

  @Column(datetime('created_at', READ_ONLY))
  createdAt!: Date;

  @Column(datetime('updated_at', READ_ONLY))
  updatedAt!: Date;

  @ManyToOne(() => VideoRequest, (request) => request.jobs)
  @JoinColumn({ name: 'request_id' })
  request?: Relation<VideoRequest>;

  @ManyToOne(() => VideoAiOutput)
  @JoinColumn({ name: 'ai_output_id' })
  aiOutput?: Relation<VideoAiOutput> | null;
}
