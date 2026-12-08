import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  type Relation,
} from 'typeorm';
import { VideoAiOutput } from '../../ai/entities/video-ai-output.entity.js';
import {
  PRIMARY_ID,
  READ_ONLY,
  datetime,
  ubigint,
  varchar,
} from '../../database/columns.js';
import { BackgroundJob } from '../../jobs/entities/background-job.entity.js';
import { GuestSession } from '../../users/entities/guest-session.entity.js';
import { User } from '../../users/entities/user.entity.js';
import { Video } from './video.entity.js';

export const REQUEST_STATUSES = [
  'pending',
  'processing',
  'completed',
  'failed',
] as const;
export type RequestStatus = (typeof REQUEST_STATUSES)[number];

// Owned by exactly one of userId / guestSessionId (CHECK ck_vr_one_owner).
@Entity('video_requests')
export class VideoRequest {
  @PrimaryGeneratedColumn(PRIMARY_ID)
  id!: string;

  @Column(ubigint('video_id'))
  videoId!: string;

  @Column(ubigint('user_id', { nullable: true }))
  userId!: string | null;

  @Column(ubigint('guest_session_id', { nullable: true }))
  guestSessionId!: string | null;

  @Column(varchar('submitted_url', 2048))
  submittedUrl!: string;

  @Column(varchar('status', 20, { default: 'pending' }))
  status!: RequestStatus;

  @Column(varchar('error_code', 40, { nullable: true }))
  errorCode!: string | null;

  @Column({ name: 'error_message', type: 'text', nullable: true })
  errorMessage!: string | null;

  // Generated: enforces one active request per owner.
  @Column(varchar('active_owner_key', 24, { nullable: true, ...READ_ONLY }))
  activeOwnerKey!: string | null;

  @Column(datetime('created_at', READ_ONLY))
  createdAt!: Date;

  @Column(datetime('updated_at', READ_ONLY))
  updatedAt!: Date;

  @Column(datetime('completed_at', { nullable: true }))
  completedAt!: Date | null;

  @Column(datetime('deleted_at', { nullable: true }))
  deletedAt!: Date | null;

  @ManyToOne(() => Video, (video) => video.requests)
  @JoinColumn({ name: 'video_id' })
  video?: Relation<Video>;

  @ManyToOne(() => User, (user) => user.requests)
  @JoinColumn({ name: 'user_id' })
  user?: Relation<User> | null;

  @ManyToOne(() => GuestSession, (guest) => guest.requests)
  @JoinColumn({ name: 'guest_session_id' })
  guestSession?: Relation<GuestSession> | null;

  @OneToMany(() => VideoAiOutput, (output) => output.request)
  aiOutputs?: Relation<VideoAiOutput>[];

  @OneToMany(() => BackgroundJob, (job) => job.request)
  jobs?: Relation<BackgroundJob>[];
}
