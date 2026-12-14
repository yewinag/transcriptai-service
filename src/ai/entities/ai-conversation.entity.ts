import { Column, Entity, ManyToOne, OneToMany, PrimaryGeneratedColumn, type Relation } from 'typeorm';
import { User } from '../../users/entities/user.entity.js';
import { Video } from '../../videos/entities/video.entity.js';
import { AiConversationMessage } from './ai-conversation-message.entity.js';
import { datetime, READ_ONLY } from '../../database/columns.js';

@Entity('ai_conversations')
export class AiConversation {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column()
  userId!: number;

  @ManyToOne(() => User, (user) => user.id)
  user?: Relation<User>;

  @Column()
  videoId!: number;

  @ManyToOne(() => Video, (video) => video.id)
  video?: Relation<Video>;

  @OneToMany(() => AiConversationMessage, (message) => message.conversation)
  messages?: Relation<AiConversationMessage>[];

  @Column(datetime('created_at', READ_ONLY))
  createdAt!: Date;

  @Column(datetime('updated_at', READ_ONLY))
  updatedAt!: Date;
}
