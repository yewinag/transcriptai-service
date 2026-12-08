import {
  Column,
  Entity,
  JoinColumn,
  OneToOne,
  PrimaryColumn,
  type Relation,
} from 'typeorm';
import {
  char,
  datetime,
  READ_ONLY,
  uint,
  varchar,
} from '../../database/columns.js';
import { VideoTranscript } from './video-transcript.entity.js';

@Entity('transcript_raw_payloads')
export class TranscriptRawPayload {
  @PrimaryColumn({ name: 'transcript_id', type: 'bigint', unsigned: true })
  transcriptId!: string;

  @Column(varchar('format', 10))
  format!: string;

  @Column(varchar('compression', 10))
  compression!: string;

  // Large: only loaded when selected explicitly.
  @Column({
    name: 'payload_gz',
    type: 'longblob',
    nullable: true,
    select: false,
  })
  payloadGz!: Buffer | null;

  @Column(char('sha256', 64))
  sha256!: string;

  @Column(uint('uncompressed_bytes'))
  uncompressedBytes!: number;

  @Column(uint('compressed_bytes', { nullable: true }))
  compressedBytes!: number | null;

  @Column(datetime('purged_at', { nullable: true }))
  purgedAt!: Date | null;

  @Column(datetime('created_at', READ_ONLY))
  createdAt!: Date;

  @OneToOne(() => VideoTranscript)
  @JoinColumn({ name: 'transcript_id' })
  transcript?: Relation<VideoTranscript>;
}
