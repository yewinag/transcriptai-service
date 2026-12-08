// Live test: writes a temporary video, transcript and result, then removes them.
import { randomBytes } from 'node:crypto';
import { ConfigModule } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { AiResultsRepository } from './../src/ai/ai-results.repository.js';
import { AiSavedResult } from './../src/ai/entities/ai-saved-result.entity.js';
import { DatabaseModule } from './../src/database/database.module.js';
import { assertLocalDatabase } from './../src/database/seed/assert-local.js';
import { TranscriptRepository } from './../src/transcript/transcript.repository.js';
import { Video } from './../src/videos/entities/video.entity.js';

describe('AiResultsRepository (live MySQL)', () => {
  const youtubeVideoId = `t${randomBytes(5).toString('hex')}`;
  let moduleRef: TestingModule;
  let dataSource: DataSource;
  let repository: AiResultsRepository;
  let ref: { transcriptId: string; videoId: string };

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [ConfigModule.forRoot({ isGlobal: true }), DatabaseModule],
      providers: [AiResultsRepository, TranscriptRepository],
    }).compile();
    assertLocalDatabase(process.env.DB_HOST, process.env.NODE_ENV);
    dataSource = moduleRef.get<DataSource>(getDataSourceToken());
    repository = moduleRef.get(AiResultsRepository);
    const transcripts = moduleRef.get(TranscriptRepository);

    await dataSource.manager.insert(Video, {
      youtubeVideoId,
      metadataFetchedAt: new Date(),
    });
    await transcripts.save(youtubeVideoId, {
      track: {
        language: 'en',
        languageCode: 'en',
        source: 'manual',
        trackKey: 'en',
        url: '',
      },
      parsed: {
        segments: [{ startMs: 0, endMs: 1, text: 'Hi.' }],
        excluded: [],
      },
      raw: Buffer.from('{}'),
    });
    ref = (await transcripts.findOriginalRef(youtubeVideoId))!;
  });

  afterAll(async () => {
    if (ref) {
      const { videoId, transcriptId } = ref;
      await dataSource.manager.delete(AiSavedResult, { transcriptId });
      for (const table of [
        'video_transcript_selections',
        'video_transcripts',
        'transcript_extractions',
      ]) {
        await dataSource.query(`DELETE FROM ${table} WHERE video_id = ?`, [
          videoId,
        ]);
      }
    }
    await dataSource?.manager.delete(Video, { youtubeVideoId });
    await moduleRef?.close();
  });

  it('keeps one result per type and language, the first one', async () => {
    const key = {
      transcriptId: ref.transcriptId,
      outputType: 'summary',
      language: 'my',
    };
    const result = { ...key, ...ref, provider: 'test', model: 'test' };
    expect(await repository.find(key)).toBeNull();

    await repository.save({ ...result, content: { text: 'မင်္ဂလာပါ။' } });
    await repository.save({ ...result, content: { text: 'second' } });

    expect(await repository.find(key)).toEqual({ text: 'မင်္ဂလာပါ။' });
    expect(await repository.find({ ...key, language: 'en' })).toBeNull();
  });
});
