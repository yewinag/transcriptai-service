import {
  Column,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  type Relation,
} from 'typeorm';
import { CollectionItem } from '../../collections/entities/collection-item.entity.js';
import {
  PRIMARY_ID,
  READ_ONLY,
  char,
  datetime,
  uint,
  varchar,
} from '../../database/columns.js';
import { VideoTranscript } from '../../transcript/entities/video-transcript.entity.js';
import { VideoRequest } from './video-request.entity.js';

@Entity('videos')
export class Video {
  @PrimaryGeneratedColumn(PRIMARY_ID)
  id!: string;

  @Column(char('youtube_video_id', 11))
  youtubeVideoId!: string;

  @Column(varchar('title', 500, { nullable: true }))
  title!: string | null;

  @Column(varchar('channel_name', 255, { nullable: true }))
  channelName!: string | null;

  @Column(varchar('channel_id', 32, { nullable: true }))
  channelId!: string | null;

  @Column(varchar('thumbnail_url', 2048, { nullable: true }))
  thumbnailUrl!: string | null;

  @Column(uint('duration_seconds', { nullable: true }))
  durationSeconds!: number | null;

  @Column(varchar('live_status', 20, { nullable: true }))
  liveStatus!: string | null;

  @Column(varchar('youtube_language_hint', 35, { nullable: true }))
  youtubeLanguageHint!: string | null;

  @Column(datetime('published_at', { nullable: true }))
  publishedAt!: Date | null;

  @Column(datetime('metadata_fetched_at'))
  metadataFetchedAt!: Date;

  @Column(datetime('created_at', READ_ONLY))
  createdAt!: Date;

  @Column(datetime('updated_at', READ_ONLY))
  updatedAt!: Date;

  @OneToMany(() => VideoTranscript, (transcript) => transcript.video)
  transcripts?: Relation<VideoTranscript>[];

  @OneToMany(() => VideoRequest, (request) => request.video)
  requests?: Relation<VideoRequest>[];

  @OneToMany(() => CollectionItem, (item) => item.video)
  collectionItems?: Relation<CollectionItem>[];
}
