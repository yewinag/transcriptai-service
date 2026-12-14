import { Column, Entity, ManyToOne, OneToMany, PrimaryGeneratedColumn, type Relation } from 'typeorm';
import { User } from '../../users/entities/user.entity.js';
import { Video } from '../../videos/entities/video.entity.js';
import { AiConversationMessage } from './ai-conversation-message.entity.js';
import { PRIMARY_ID, READ_ONLY, datetime, ubigint } from '../../database/columns.js';

@Entity('ai_conversations')
export class AiConversation {
  @PrimaryGeneratedColumn(PRIMARY_ID)
  id!: string;

  @Column(ubigint('user_id'))
  userId!: string;

  @ManyToOne(() => User, (user) => user.id)
  user?: Relation<User>;

  @Column(ubigint('video_id'))
  videoId!: string;

  @ManyToOne(() => Video, (video) => video.id)
  video?: Relation<Video>;

  @OneToMany(() => AiConversationMessage, (message) => message.conversation)
  messages?: Relation<AiConversationMessage>[];

  @Column(datetime('created_at', READ_ONLY))
  createdAt!: Date;

  @Column(datetime('updated_at', READ_ONLY))
  updatedAt!: Date;
}
