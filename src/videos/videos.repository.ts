import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, QueryFailedError } from 'typeorm';
import { TranscriptExtraction } from '../transcript/entities/transcript-extraction.entity.js';
import { VideoTranscript } from '../transcript/entities/video-transcript.entity.js';
import { Video } from './entities/video.entity.js';
import {
  type CaptionTracks,
  type VideoDetails,
  watchUrl,
} from './video-check.js';

// Marks the extraction rows written here, so their JSON shape is known.
// Version 1 held English tracks only, so its rows are not read as a full check.
export const CHECK_VERSION = 'nodejs-check-2';

const isDuplicate = (error: unknown) =>
  error instanceof QueryFailedError &&
  (error.driverError as { code?: string }).code === 'ER_DUP_ENTRY';

const clip = (value: string | null, length: number) =>
  value === null ? null : value.slice(0, length);

@Injectable()
export class VideosRepository {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  async find(youtubeVideoId: string): Promise<VideoDetails | null> {
    const video = await this.dataSource
      .getRepository(Video)
      .findOneBy({ youtubeVideoId });
    if (!video) return null;

    const captions = await this.findCaptions(video.id);
    return {
      videoId: video.youtubeVideoId,
      url: watchUrl(video.youtubeVideoId),
      title: video.title,
      channelName: video.channelName,
      durationSeconds: video.durationSeconds,
      thumbnailUrl: video.thumbnailUrl,
      liveStatus: video.liveStatus,
      hasCaptions: captions
        ? captions.manual.length + captions.automatic.length > 0
        : null,
      captions: captions ?? { manual: [], automatic: [] },
    };
  }

  /** Stores a checked video. Does nothing if it was stored meanwhile. */
  async save(details: VideoDetails): Promise<void> {
    const now = new Date();
    try {
      await this.dataSource.transaction(async (manager) => {
        const { identifiers } = await manager.insert(Video, {
          youtubeVideoId: details.videoId,
          title: clip(details.title, 500),
          channelName: clip(details.channelName, 255),
          thumbnailUrl: clip(details.thumbnailUrl, 2048),
          durationSeconds:
            details.durationSeconds === null
              ? null
              : Math.round(details.durationSeconds),
          liveStatus: clip(details.liveStatus, 20),
          metadataFetchedAt: now,
        });
        await manager.save(TranscriptExtraction, {
          videoId: String(identifiers[0].id),
          status: 'completed',
          availableTracks: details.captions,
          extractorVersion: CHECK_VERSION,
          startedAt: now,
          finishedAt: now,
        });
      });
    } catch (error) {
      if (!isDuplicate(error)) throw error;
    }
  }

  // From the saved check, or else from original transcripts already stored.
  private async findCaptions(videoId: string): Promise<CaptionTracks | null> {
    const check = await this.dataSource
      .getRepository(TranscriptExtraction)
      .findOne({
        where: { videoId, extractorVersion: CHECK_VERSION },
        order: { id: 'DESC' },
      });
    if (check) return check.availableTracks as CaptionTracks;

    const transcripts = await this.dataSource
      .getRepository(VideoTranscript)
      .findBy({ videoId, role: 'original', status: 'completed' });
    if (transcripts.length === 0) return null;

    const codes = (source: string) => [
      ...new Set(
        transcripts
          .filter((t) => t.source === source)
          .map((t) => t.languageCode),
      ),
    ];
    return { manual: codes('manual'), automatic: codes('asr') };
  }
}
