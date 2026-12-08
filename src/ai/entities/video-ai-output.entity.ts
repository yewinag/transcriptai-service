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
  READ_ONLY,
  datetime,
  ubigint,
  uint,
  varchar,
} from '../../database/columns.js';
import { VideoTranscript } from '../../transcript/entities/video-transcript.entity.js';
import {
  type RequestStatus,
  VideoRequest,
} from '../../videos/entities/video-request.entity.js';

export const AI_OUTPUT_TYPES = [
  'summary',
  'key_insights',
  'structured_notes',
  'clean_transcript',
] as const;
export type AiOutputType = (typeof AI_OUTPUT_TYPES)[number];

@Entity('video_ai_outputs')
export class VideoAiOutput {
  @PrimaryGeneratedColumn(PRIMARY_ID)
  id!: string;

  @Column(ubigint('request_id'))
  requestId!: string;

  // Must match the video of both the request and the transcript.
  @Column(ubigint('video_id'))
  videoId!: string;

  @Column(ubigint('transcript_id'))
  transcriptId!: string;

  @Column(varchar('output_type', 40))
  outputType!: AiOutputType;

  @Column(varchar('language', 35))
  language!: string;

  @Column(uint('generation_no'))
  generationNo!: number;

  @Column({ name: 'content', type: 'json', nullable: true })
  content!: unknown;

  @Column(varchar('status', 20, { default: 'pending' }))
  status!: RequestStatus;

  @Column(varchar('model_name', 100, { nullable: true }))
  modelName!: string | null;

  @Column({ name: 'error_message', type: 'text', nullable: true })
  errorMessage!: string | null;

  @Column(datetime('created_at', READ_ONLY))
  createdAt!: Date;

  @Column(datetime('updated_at', READ_ONLY))
  updatedAt!: Date;

  @Column(datetime('completed_at', { nullable: true }))
  completedAt!: Date | null;

  @ManyToOne(() => VideoRequest, (request) => request.aiOutputs)
  @JoinColumn({ name: 'request_id' })
  request?: Relation<VideoRequest>;

  @ManyToOne(() => VideoTranscript)
  @JoinColumn({ name: 'transcript_id' })
  transcript?: Relation<VideoTranscript>;
}
