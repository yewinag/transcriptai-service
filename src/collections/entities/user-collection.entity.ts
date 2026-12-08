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
  datetime,
  ubigint,
  varchar,
} from '../../database/columns.js';
import { User } from '../../users/entities/user.entity.js';
import { CollectionItem } from './collection-item.entity.js';

@Entity('user_collections')
export class UserCollection {
  @PrimaryGeneratedColumn(PRIMARY_ID)
  id!: string;

  @Column(ubigint('user_id'))
  userId!: string;

  @Column(varchar('name', 150))
  name!: string;

  @Column({ name: 'description', type: 'text', nullable: true })
  description!: string | null;

  @Column(datetime('created_at', READ_ONLY))
  createdAt!: Date;

  @Column(datetime('updated_at', READ_ONLY))
  updatedAt!: Date;

  @ManyToOne(() => User, (user) => user.collections)
  @JoinColumn({ name: 'user_id' })
  user?: Relation<User>;

  @OneToMany(() => CollectionItem, (item) => item.collection)
  items?: Relation<CollectionItem>[];
}
