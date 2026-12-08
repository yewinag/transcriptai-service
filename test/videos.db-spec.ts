// Live test: writes one temporary video to the local database and removes it.
import { randomBytes } from 'node:crypto';
import { Test, TestingModule } from '@nestjs/testing';
import { ConfigModule } from '@nestjs/config';
import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { DatabaseModule } from './../src/database/database.module.js';
import { assertLocalDatabase } from './../src/database/seed/assert-local.js';
import { TranscriptExtraction } from './../src/transcript/entities/transcript-extraction.entity.js';
import { Video } from './../src/videos/entities/video.entity.js';
import { type VideoDetails, watchUrl } from './../src/videos/video-check.js';
import { VideosRepository } from './../src/videos/videos.repository.js';

describe('VideosRepository (live MySQL)', () => {
  const videoId = `t_${randomBytes(8).toString('base64url')}`.slice(0, 11);
  const details: VideoDetails = {
    videoId,
    url: watchUrl(videoId),
    title: 'Temporary test video မြန်မာ',
    channelName: 'Test',
    durationSeconds: 19,
    thumbnailUrl: null,
    liveStatus: 'not_live',
    hasEnglishCaptions: true,
    englishCaptions: { manual: ['en'], automatic: [] },
  };
  let moduleRef: TestingModule;
  let dataSource: DataSource;
  let repository: VideosRepository;

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [ConfigModule.forRoot({ isGlobal: true }), DatabaseModule],
      providers: [VideosRepository],
    }).compile();
    assertLocalDatabase(process.env.DB_HOST, process.env.NODE_ENV);
    dataSource = moduleRef.get<DataSource>(getDataSourceToken());
    repository = moduleRef.get(VideosRepository);
  });

  afterAll(async () => {
    const video = await dataSource
      ?.getRepository(Video)
      .findOneBy({ youtubeVideoId: videoId });
    if (video) {
      await dataSource
        .getRepository(TranscriptExtraction)
        .delete({ videoId: video.id });
      await dataSource.getRepository(Video).delete({ id: video.id });
    }
    await moduleRef?.close();
  });

  it('saves a video once and reads it back', async () => {
    expect(await repository.find(videoId)).toBeNull();

    await repository.save(details);
    await repository.save(details); // a second save must be harmless

    expect(await repository.find(videoId)).toEqual(details);
  });
});
