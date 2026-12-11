// Live test: writes one temporary video and transcript, then removes them.
import { randomBytes } from 'node:crypto';
import { Test, TestingModule } from '@nestjs/testing';
import { ConfigModule } from '@nestjs/config';
import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { DatabaseModule } from './../src/database/database.module.js';
import { assertLocalDatabase } from './../src/database/seed/assert-local.js';
import { TranscriptExtraction } from './../src/transcript/entities/transcript-extraction.entity.js';
import { TranscriptSegment } from './../src/transcript/entities/transcript-segment.entity.js';
import { VideoTranscriptSelection } from './../src/transcript/entities/video-transcript-selection.entity.js';
import { VideoTranscript } from './../src/transcript/entities/video-transcript.entity.js';
import {
  OriginalLanguageConflictError,
  RefetchLimitError,
  TranscriptRepository,
} from './../src/transcript/transcript.repository.js';
import { Video } from './../src/videos/entities/video.entity.js';

describe('TranscriptRepository (live MySQL)', () => {
  const youtubeVideoId = `t_${randomBytes(8).toString('base64url')}`.slice(
    0,
    11,
  );
  // More than one insert chunk, with text that must survive unchanged.
  const segments = Array.from({ length: 501 }, (_, index) => ({
    startMs: index * 10,
    endMs: index * 10 + 10,
    text: index === 0 ? ' မြန်မာ 😀\n' : `line ${index}`,
  }));
  const captions = {
    track: {
      language: 'my',
      languageCode: 'my',
      trackKey: 'my-orig',
      source: 'asr' as const,
      url: 'https://www.youtube.com/api/timedtext',
    },
    parsed: { segments, excluded: [{ position: 3, start_ms: 5 }] },
    raw: Buffer.from('{"events":[]}'),
  };
  let moduleRef: TestingModule;
  let dataSource: DataSource;
  let repository: TranscriptRepository;

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [ConfigModule.forRoot({ isGlobal: true }), DatabaseModule],
      providers: [TranscriptRepository],
    }).compile();
    assertLocalDatabase(process.env.DB_HOST, process.env.NODE_ENV);
    dataSource = moduleRef.get<DataSource>(getDataSourceToken());
    repository = moduleRef.get(TranscriptRepository);
    await dataSource.manager.insert(Video, {
      youtubeVideoId,
      metadataFetchedAt: new Date(),
    });
  });

  afterAll(async () => {
    const manager = dataSource?.manager;
    const video = await manager?.findOneBy(Video, { youtubeVideoId });
    if (video) {
      // Segments, warnings and receipts cascade with the transcript.
      const where = { videoId: video.id };
      await manager.delete(VideoTranscriptSelection, where);
      await manager.delete(VideoTranscript, where);
      await manager.delete(TranscriptExtraction, where);
      await manager.delete(Video, { id: video.id });
    }
    await moduleRef?.close();
  });

  it('saves a transcript once and reads it back unchanged', async () => {
    expect(await repository.findOriginal(youtubeVideoId)).toBeNull();

    await repository.save(youtubeVideoId, captions);
    await repository.save(youtubeVideoId, captions); // must be harmless

    expect(await repository.findOriginal(youtubeVideoId)).toEqual({
      videoId: youtubeVideoId,
      title: null,
      channelName: null,
      durationSeconds: null,
      thumbnailUrl: null,
      language: 'my',
      languageCode: 'my',
      captionType: 'automatic',
      segments,
    });
  });

  it('refuses a second original in another language and keeps the first', async () => {
    const thai = {
      ...captions,
      track: {
        ...captions.track,
        language: 'th',
        languageCode: 'th',
        trackKey: 'th-orig',
      },
    };

    await expect(repository.save(youtubeVideoId, thai)).rejects.toThrow(
      OriginalLanguageConflictError,
    );

    const stored = await repository.findOriginal(youtubeVideoId);
    expect(stored).toMatchObject({ language: 'my' });
    const video = await dataSource
      .getRepository(Video)
      .findOneByOrFail({ youtubeVideoId });
    expect(
      await dataSource
        .getRepository(VideoTranscript)
        .countBy({ videoId: video.id, language: 'th' }),
    ).toBe(0);
  });

  it('replaces the original as a new version and keeps the old one withdrawn', async () => {
    const video = await dataSource
      .getRepository(Video)
      .findOneByOrFail({ youtubeVideoId });
    const before = await repository.findOriginal(youtubeVideoId);
    const refetched = [{ startMs: 0, endMs: 10, text: 'a new fetch' }];

    const result = await repository.replaceOriginal(youtubeVideoId, {
      ...captions,
      parsed: { segments: refetched, excluded: [] },
    });

    expect(result).toMatchObject({ unchanged: false });
    expect(await repository.findOriginal(youtubeVideoId)).toMatchObject({
      language: 'my',
      segments: refetched,
    });
    const versions = await dataSource.getRepository(VideoTranscript).find({
      where: { videoId: video.id, language: 'my' },
      order: { version: 'ASC' },
    });
    expect(versions.map((v) => [v.version, v.status])).toEqual([
      [1, 'withdrawn'],
      [2, 'completed'],
    ]);
    expect(versions.map((v) => v.reviewStatus)).toEqual(['incorrect', null]);
    expect(versions[0].reviewedAt).toBeInstanceOf(Date);
    const oldSegments = await dataSource
      .getRepository(TranscriptSegment)
      .countBy({ transcriptId: versions[0].id });
    expect(oldSegments).toBe(before?.segments.length);
  });

  it('allows only one re-fetch per video', async () => {
    const again = [{ startMs: 0, endMs: 10, text: 'a second fetch' }];

    await expect(
      repository.replaceOriginal(youtubeVideoId, {
        ...captions,
        parsed: { segments: again, excluded: [] },
      }),
    ).rejects.toThrow(RefetchLimitError);
    expect(await repository.refetchUsed(youtubeVideoId)).toBe(true);
    expect(await repository.findOriginal(youtubeVideoId)).toMatchObject({
      segments: [{ startMs: 0, endMs: 10, text: 'a new fetch' }],
    });
  });

  it('records a correct answer on the stored version', async () => {
    expect(await repository.markCorrect(youtubeVideoId)).toBe(true);

    const video = await dataSource
      .getRepository(Video)
      .findOneByOrFail({ youtubeVideoId });
    const current = await dataSource
      .getRepository(VideoTranscript)
      .findOneByOrFail({
        videoId: video.id,
        status: 'completed',
      });
    expect(current.reviewStatus).toBe('correct');
    expect(current.reviewedAt).toBeInstanceOf(Date);
  });
});
