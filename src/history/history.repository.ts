// A user's history is their video_requests: one row per video, whose
// completed_at is when they last opened it.
import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, IsNull } from 'typeorm';
import { VideoRequest } from '../videos/entities/video-request.entity.js';
import { Video } from '../videos/entities/video.entity.js';

export interface HistoryItem {
  videoId: string;
  title: string | null;
  channelName: string | null;
  durationSeconds: number | null;
  thumbnailUrl: string | null;
  lastViewedAt: Date;
}

@Injectable()
export class HistoryRepository {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  /** Does nothing if the video is not stored. */
  async record(
    userId: string,
    youtubeVideoId: string,
    submittedUrl: string,
  ): Promise<void> {
    const video = await this.dataSource
      .getRepository(Video)
      .findOneBy({ youtubeVideoId });
    if (!video) return;

    const requests = this.dataSource.getRepository(VideoRequest);
    const existing = await requests.findOne({
      where: {
        userId,
        videoId: video.id,
        status: 'completed',
        deletedAt: IsNull(),
      },
      order: { id: 'DESC' },
    });
    const completedAt = new Date();
    if (existing) {
      await requests.update({ id: existing.id }, { completedAt });
      return;
    }
    await requests.insert({
      userId,
      videoId: video.id,
      submittedUrl,
      status: 'completed',
      completedAt,
    });
  }

  /** Newest first. */
  async list(
    userId: string,
    limit: number,
    offset: number,
  ): Promise<HistoryItem[]> {
    return this.dataSource.query(
      `SELECT v.youtube_video_id AS videoId, v.title, v.channel_name AS channelName,
              v.duration_seconds AS durationSeconds, v.thumbnail_url AS thumbnailUrl,
              MAX(COALESCE(r.completed_at, r.created_at)) AS lastViewedAt
         FROM video_requests r
         JOIN videos v ON v.id = r.video_id
        WHERE r.user_id = ? AND r.status = 'completed' AND r.deleted_at IS NULL
        GROUP BY v.id
        ORDER BY lastViewedAt DESC, v.id DESC
        LIMIT ? OFFSET ?`,
      [userId, limit, offset],
    );
  }
}
