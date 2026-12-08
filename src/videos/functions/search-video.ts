// Search by URL or video ID.
import { BadRequestException } from '@nestjs/common';
import type { VideoCheck } from '../video-check.js';
import { isUnfinished, toVideoDetails } from '../video-details.js';
import type { VideosRepository } from '../videos.repository.js';
import { extractVideoId } from '../youtube-url.js';
import type { YouTubeClient } from '../youtube.client.js';

export interface SearchVideoDeps {
  youtube: Pick<YouTubeClient, 'getInfo'>;
  videos: Pick<VideosRepository, 'find' | 'save'>;
}

export function requireVideoId(input: string): string {
  const videoId = extractVideoId(input);
  if (!videoId) {
    throw new BadRequestException('Invalid YouTube URL or video ID.');
  }
  return videoId;
}

/** The database first: YouTube is only asked about videos not stored yet. */
export async function searchVideo(
  videoId: string,
  { youtube, videos }: SearchVideoDeps,
): Promise<VideoCheck> {
  const stored = await videos.find(videoId);
  if (stored) return { ...stored, source: 'database' };

  const details = toVideoDetails(videoId, await youtube.getInfo(videoId));
  if (!isUnfinished(details.liveStatus)) await videos.save(details);
  return { ...details, source: 'youtube' };
}
