import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { VideosRepository } from './videos.repository.js';
import { VideosService } from './videos.service.js';
import { YouTubeClient } from './youtube.client.js';
import { createFetchVideoInfo, FETCH_VIDEO_INFO } from './yt-dlp.js';

@Module({
  providers: [
    VideosService,
    VideosRepository,
    YouTubeClient,
    {
      provide: FETCH_VIDEO_INFO,
      inject: [ConfigService],
      useFactory: (config: ConfigService) =>
        createFetchVideoInfo(config.get<string>('YT_DLP_COOKIES_FILE')),
    },
  ],
  exports: [VideosRepository, YouTubeClient],
})
export class VideosModule {}
