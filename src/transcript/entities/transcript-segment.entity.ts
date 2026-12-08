import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  type Relation,
} from 'typeorm';
import { uint } from '../../database/columns.js';
import { VideoTranscript } from './video-transcript.entity.js';

@Entity('transcript_segments')
export class TranscriptSegment {
  @PrimaryColumn({ name: 'transcript_id', type: 'bigint', unsigned: true })
  transcriptId!: string;

  @PrimaryColumn({ name: 'sequence_no', type: 'int', unsigned: true })
  sequenceNo!: number;

  @Column(uint('start_ms'))
  startMs!: number;

  @Column(uint('end_ms'))
  endMs!: number;

  @Column({ name: 'text', type: 'text' })
  text!: string;

  @ManyToOne(() => VideoTranscript, (transcript) => transcript.segments)
  @JoinColumn({ name: 'transcript_id' })
  transcript?: Relation<VideoTranscript>;
}
