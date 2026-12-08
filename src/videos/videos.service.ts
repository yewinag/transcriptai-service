import { Injectable } from '@nestjs/common';
import { requireVideoId, searchVideo } from './functions/search-video.js';
import type { VideoCheck } from './video-check.js';
import { VideosRepository } from './videos.repository.js';
import { YouTubeClient } from './youtube.client.js';

@Injectable()
export class VideosService {
  private readonly pending = new Map<string, Promise<VideoCheck>>();

  constructor(
    private readonly youtube: YouTubeClient,
    private readonly videos: VideosRepository,
  ) {}

  async checkVideo(input: string): Promise<VideoCheck> {
    const videoId = requireVideoId(input);
    // Simultaneous requests for one video share a single lookup.
    let lookup = this.pending.get(videoId);
    if (!lookup) {
      lookup = searchVideo(videoId, {
        youtube: this.youtube,
        videos: this.videos,
      }).finally(() => this.pending.delete(videoId));
      this.pending.set(videoId, lookup);
    }
    return lookup;
  }
}
