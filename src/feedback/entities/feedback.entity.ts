import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';
import { PRIMARY_ID, READ_ONLY, datetime, ubigint, varchar } from '../../database/columns.js';

// A rating and written comments about the website (migration 0014). Kept for every submission, never shown publicly.
@Entity('feedback')
export class Feedback {
  @PrimaryGeneratedColumn(PRIMARY_ID)
  id!: string;

  // Exactly one owner is set by the service: a signed-in user, or a guest's browser session.
  @Column(ubigint('user_id', { nullable: true }))
  userId!: string | null;

  @Column(ubigint('guest_session_id', { nullable: true }))
  guestSessionId!: string | null;

  @Column(varchar('page', 20))
  page!: 'contact' | 'result';

  @Column(varchar('youtube_video_id', 20, { nullable: true }))
  youtubeVideoId!: string | null;

  @Column({ name: 'rating', type: 'tinyint', unsigned: true })
  rating!: number;

  @Column(varchar('title', 120))
  title!: string;

  @Column({ name: 'description', type: 'text' })
  description!: string;

  @Column(datetime('created_at', READ_ONLY))
  createdAt!: Date;
}
