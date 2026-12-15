import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { VideosRepository } from './videos.repository.js';
import { VideosService } from './videos.service.js';
import { YouTubeClient } from './youtube.client.js';
import {
  COOKIES_B64_SETTING,
  COOKIES_FILE_SETTING,
  resolveCookiesFile,
} from './youtube-cookies.js';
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
        createFetchVideoInfo(
          resolveCookiesFile(
            config.get<string>(COOKIES_B64_SETTING),
            config.get<string>(COOKIES_FILE_SETTING),
          ),
        ),
    },
  ],
  exports: [VideosRepository, YouTubeClient],
})
export class VideosModule {}
