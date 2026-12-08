import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  type Relation,
} from 'typeorm';
import {
  datetime,
  READ_ONLY,
  ubigint,
  varchar,
} from '../../database/columns.js';
import {
  type TranscriptRole,
  VideoTranscript,
} from './video-transcript.entity.js';

// The default transcript per (video, language, role).
@Entity('video_transcript_selections')
export class VideoTranscriptSelection {
  @PrimaryColumn({ name: 'video_id', type: 'bigint', unsigned: true })
  videoId!: string;

  @PrimaryColumn({ name: 'language', type: 'varchar', length: 35 })
  language!: string;

  @PrimaryColumn({ name: 'role', type: 'varchar', length: 12 })
  role!: TranscriptRole;

  @Column(ubigint('transcript_id'))
  transcriptId!: string;

  @Column(varchar('selected_by', 10))
  selectedBy!: 'policy' | 'user' | 'admin';

  @Column(varchar('reason', 200, { nullable: true }))
  reason!: string | null;

  @Column(datetime('created_at', READ_ONLY))
  createdAt!: Date;

  @Column(datetime('updated_at', READ_ONLY))
  updatedAt!: Date;

  @ManyToOne(() => VideoTranscript)
  @JoinColumn({ name: 'transcript_id' })
  transcript?: Relation<VideoTranscript>;
}
