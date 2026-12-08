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
} from '../../database/columns.js';
import { Video } from '../../videos/entities/video.entity.js';
import { UserCollection } from './user-collection.entity.js';

@Entity('collection_items')
export class CollectionItem {
  @PrimaryGeneratedColumn(PRIMARY_ID)
  id!: string;

  @Column(ubigint('collection_id'))
  collectionId!: string;

  @Column(ubigint('video_id'))
  videoId!: string;

  @Column(datetime('saved_at', READ_ONLY))
  savedAt!: Date;

  @ManyToOne(() => UserCollection, (collection) => collection.items)
  @JoinColumn({ name: 'collection_id' })
  collection?: Relation<UserCollection>;

  @ManyToOne(() => Video, (video) => video.collectionItems)
  @JoinColumn({ name: 'video_id' })
  video?: Relation<Video>;
}
