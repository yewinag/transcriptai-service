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
  varchar,
} from '../../database/columns.js';
import { VideoTranscript } from './video-transcript.entity.js';

@Entity('transcript_warnings')
export class TranscriptWarning {
  @PrimaryGeneratedColumn(PRIMARY_ID)
  id!: string;

  @Column(ubigint('transcript_id'))
  transcriptId!: string;

  @Column(varchar('code', 50))
  code!: string;

  @Column(varchar('severity', 10))
  severity!: 'info' | 'warning';

  @Column(varchar('detail', 500, { nullable: true }))
  detail!: string | null;

  @Column({ name: 'data', type: 'json', nullable: true })
  data!: unknown;

  @Column(datetime('created_at', READ_ONLY))
  createdAt!: Date;

  @ManyToOne(() => VideoTranscript, (transcript) => transcript.warnings)
  @JoinColumn({ name: 'transcript_id' })
  transcript?: Relation<VideoTranscript>;
}
