import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  type Relation,
} from 'typeorm';
import {
  PRIMARY_ID,
  READ_ONLY,
  char,
  datetime,
  ubigint,
  uint,
  varchar,
} from '../../database/columns.js';
import { Video } from '../../videos/entities/video.entity.js';
import { TranscriptExtraction } from './transcript-extraction.entity.js';
import { TranscriptSegment } from './transcript-segment.entity.js';
import { TranscriptWarning } from './transcript-warning.entity.js';

export type TranscriptRole = 'original' | 'translation';
export type TranscriptStatus = 'completed' | 'failed' | 'withdrawn';
// The user's answer to "is this transcript correct?"
export type ReviewStatus = 'correct' | 'incorrect';
export type TranscriptSource =
  'manual' | 'asr' | 'stt' | 'human_translation' | 'machine_translation';

const ratio = (name: string) =>
  ({ name, type: 'decimal', precision: 4, scale: 3, nullable: true }) as const;

// An immutable body of timestamped text: a change is a new version, not an update.
@Entity('video_transcripts')
export class VideoTranscript {
  @PrimaryGeneratedColumn(PRIMARY_ID)
  id!: string;

  @Column(ubigint('video_id'))
  videoId!: string;

  @Column(ubigint('extraction_id'))
  extractionId!: string;

  @Column(varchar('language', 35))
  language!: string;

  @Column(varchar('language_code', 35))
  languageCode!: string;

  @Column(varchar('source', 30))
  source!: TranscriptSource;

  @Column(varchar('provider', 40))
  provider!: string;

  @Column(varchar('track_key', 64, { nullable: true }))
  trackKey!: string | null;

  @Column(ubigint('source_transcript_id', { nullable: true }))
  sourceTranscriptId!: string | null;

  @Column(varchar('role', 12, READ_ONLY))
  role!: TranscriptRole;

  @Column(varchar('parent_role', 12, { nullable: true, ...READ_ONLY }))
  parentRole!: 'original' | null;

  @Column(uint('version', { default: 1 }))
  version!: number;

  @Column(char('lineage_key', 64, READ_ONLY))
  lineageKey!: string;

  @Column(varchar('status', 20, { default: 'completed' }))
  status!: TranscriptStatus;

  @Column({
    name: 'quality_rules_version',
    type: 'smallint',
    unsigned: true,
    default: 1,
  })
  qualityRulesVersion!: number;

  @Column(varchar('detected_script', 20, { nullable: true }))
  detectedScript!: string | null;

  // DECIMAL columns are read as strings.
  @Column(ratio('script_ratio'))
  scriptRatio!: string | null;

  @Column(ratio('speech_ratio'))
  speechRatio!: string | null;

  @Column(ratio('unique_ratio'))
  uniqueRatio!: string | null;

  @Column(ratio('coverage_ratio'))
  coverageRatio!: string | null;

  @Column(varchar('encoding_label', 25, { nullable: true }))
  encodingLabel!: string | null;

  @Column(uint('segment_count', { default: 0 }))
  segmentCount!: number;

  @Column(char('content_hash', 64))
  contentHash!: string;

  // Set together: both NULL until the user answers.
  @Column(varchar('review_status', 10, { nullable: true }))
  reviewStatus!: ReviewStatus | null;

  @Column(datetime('reviewed_at', { precision: 3, nullable: true }))
  reviewedAt!: Date | null;

  @Column(datetime('created_at', READ_ONLY))
  createdAt!: Date;

  @Column(datetime('updated_at', READ_ONLY))
  updatedAt!: Date;

  @ManyToOne(() => Video, (video) => video.transcripts)
  @JoinColumn({ name: 'video_id' })
  video?: Relation<Video>;

  @ManyToOne(() => TranscriptExtraction)
  @JoinColumn({ name: 'extraction_id' })
  extraction?: Relation<TranscriptExtraction>;

  @ManyToOne(() => VideoTranscript)
  @JoinColumn({ name: 'source_transcript_id' })
  sourceTranscript?: Relation<VideoTranscript> | null;

  @OneToMany(() => TranscriptSegment, (segment) => segment.transcript)
  segments?: Relation<TranscriptSegment>[];

  @OneToMany(() => TranscriptWarning, (warning) => warning.transcript)
  warnings?: Relation<TranscriptWarning>[];
}
