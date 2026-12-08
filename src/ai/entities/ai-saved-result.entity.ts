import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';
import {
  PRIMARY_ID,
  READ_ONLY,
  datetime,
  ubigint,
  varchar,
} from '../../database/columns.js';

// A result shared by everyone: one per transcript version, type and language.
@Entity('ai_results')
export class AiSavedResult {
  @PrimaryGeneratedColumn(PRIMARY_ID)
  id!: string;

  @Column(ubigint('video_id'))
  videoId!: string;

  @Column(ubigint('transcript_id'))
  transcriptId!: string;

  @Column(varchar('output_type', 40))
  outputType!: string;

  @Column(varchar('language', 35))
  language!: string;

  @Column({ name: 'content', type: 'json' })
  content!: object;

  @Column(varchar('provider', 100))
  provider!: string;

  @Column(varchar('model', 100))
  model!: string;

  @Column(datetime('created_at', READ_ONLY))
  createdAt!: Date;
}
