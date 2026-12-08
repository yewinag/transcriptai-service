import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  type Relation,
} from 'typeorm';
import {
  PRIMARY_ID,
  datetime,
  ubigint,
  varchar,
} from '../../database/columns.js';
import { Video } from '../../videos/entities/video.entity.js';

export type ExtractionStatus = 'running' | 'completed' | 'failed';

// One row per extraction attempt, whether or not it produced a transcript.
@Entity('transcript_extractions')
export class TranscriptExtraction {
  @PrimaryGeneratedColumn(PRIMARY_ID)
  id!: string;

  @Column(ubigint('video_id'))
  videoId!: string;

  @Column(ubigint('video_request_id', { nullable: true }))
  videoRequestId!: string | null;

  @Column(varchar('status', 20))
  status!: ExtractionStatus;

  @Column(varchar('error_code', 40, { nullable: true }))
  errorCode!: string | null;

  @Column({ name: 'error_message', type: 'text', nullable: true })
  errorMessage!: string | null;

  @Column(varchar('spoken_language', 35, { nullable: true }))
  spokenLanguage!: string | null;

  @Column(varchar('spoken_language_basis', 40, { nullable: true }))
  spokenLanguageBasis!: string | null;

  @Column(varchar('spoken_language_confidence', 10, { nullable: true }))
  spokenLanguageConfidence!: string | null;

  @Column({ name: 'language_evidence', type: 'json', nullable: true })
  languageEvidence!: unknown;

  @Column({ name: 'available_tracks', type: 'json', nullable: true })
  availableTracks!: unknown;

  @Column({ name: 'rejected_tracks', type: 'json', nullable: true })
  rejectedTracks!: unknown;

  @Column(varchar('extractor_version', 40))
  extractorVersion!: string;

  @Column({
    name: 'retry_attempts',
    type: 'smallint',
    unsigned: true,
    default: 0,
  })
  retryAttempts!: number;

  @Column(datetime('started_at', { precision: 3, nullable: true }))
  startedAt!: Date | null;

  @Column(datetime('finished_at', { precision: 3, nullable: true }))
  finishedAt!: Date | null;

  @ManyToOne(() => Video)
  @JoinColumn({ name: 'video_id' })
  video?: Relation<Video>;
}
