// The transcript, translation and AI routes through the real services. Only
// YouTube, the database, the translator and the AI are replaced.
import { INestApplication, Module } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AiResultsRepository } from './../src/ai/ai-results.repository.js';
import { AiUsageRepository } from './../src/ai/ai-usage.repository.js';
import { AI_SETTINGS, TEXT_GENERATOR } from './../src/ai/ai.service.js';
import { AppModule } from './../src/app.module.js';
import { setupApp } from './../src/app.setup.js';
import { DatabaseModule } from './../src/database/database.module.js';
import {
  type NewCaptions,
  type StoredTranscript,
  TranscriptRepository,
} from './../src/transcript/transcript.repository.js';
import { TRANSLATOR } from './../src/transcript/transcript.service.js';
import { VideosRepository } from './../src/videos/videos.repository.js';
import { FETCH_VIDEO_INFO } from './../src/videos/yt-dlp.js';
import { HistoryRepository } from './../src/history/history.repository.js';
import { RefreshTokensRepository } from './../src/auth/refresh-tokens.repository.js';
import { UsersRepository } from './../src/users/users.repository.js';
import { GuestSessionsRepository } from './../src/users/guest-sessions.repository.js';
import { AdminRepository } from './../src/admin/admin.repository.js';
import { FeedbackRepository } from './../src/feedback/feedback.repository.js';
import { SupportRepository } from './../src/support/support.repository.js';

@Module({})
class NoDatabaseModule {}

const API_KEY = 'test-key-'.padEnd(32, 'x');
const URL = 'https://youtu.be/jNQXAC9IVRw?si=abc';
const info = {
  title: 'A video',
  language: 'en',
  subtitles: {
    en: [{ ext: 'json3', url: 'https://www.youtube.com/api/timedtext' }],
  },
};
const captions = {
  events: [
    { tStartMs: 0, dDurationMs: 1000, segs: [{ utf8: 'Hello' }] },
    { tStartMs: 1000, dDurationMs: 1000, segs: [{ utf8: 'world.' }] },
    { tStartMs: 2000, dDurationMs: 500, segs: [{ utf8: '\n' }] },
  ],
};

describe('Transcript and AI routes (e2e)', () => {
  let app: INestApplication<App>;
  const stored = new Map<string, StoredTranscript>();
  const fetchInfo = vi.fn();
  const download = vi.fn();
  const translator = vi.fn();
  const generate = vi.fn();

  const transcripts = {
    findOriginal: async (id: string) => stored.get(id) ?? null,
    findOriginalRef: async () => ({ videoId: '1', transcriptId: '1' }),
    save: async (videoId: string, { track, parsed }: NewCaptions) => {
      stored.set(videoId, {
        videoId,
        title: 'A video',
        channelName: 'A channel',
        durationSeconds: 2,
        thumbnailUrl: null,
        language: track.language,
        languageCode: track.languageCode,
        captionType: 'manual',
        segments: parsed.segments,
      });
    },
  };

  const get = (path: string, query: object) =>
    request(app.getHttpServer())
      .get(path)
      .set('x-api-key', API_KEY)
      .query(query);
  // A guest's browser session, as the website sends it.
  const GUEST_SESSION = 'g'.repeat(43);
  const ai = (body: object) =>
    request(app.getHttpServer())
      .post('/ai')
      .set('x-api-key', API_KEY)
      .set('x-guest-session', GUEST_SESSION)
      .send(body);
  // A signed-in Pro user (currentPlan is stubbed to 'pro').
  const aiAsPro = (body: object, token: string) =>
    request(app.getHttpServer())
      .post('/ai')
      .set('x-api-key', API_KEY)
      .set('Authorization', `Bearer ${token}`)
      .send(body);

  beforeEach(async () => {
    vi.stubEnv('API_KEY', API_KEY);
    vi.stubEnv('JWT_SECRET', 'test-secret-'.padEnd(32, 'x'));
    stored.clear();
    fetchInfo.mockReset().mockResolvedValue(info);
    download
      .mockReset()
      .mockImplementation(async () => new Response(JSON.stringify(captions)));
    translator
      .mockReset()
      .mockImplementation(async (texts: string[]) =>
        texts.map(() => 'မင်္ဂလာပါ။'),
      );
    generate.mockReset().mockResolvedValue('{"text":"A greeting."}');
    vi.stubGlobal('fetch', download);

    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideModule(DatabaseModule)
      .useModule(NoDatabaseModule)
      .overrideProvider(TranscriptRepository)
      .useValue(transcripts)
      .overrideProvider(VideosRepository)
      .useValue({ find: async () => null, save: async () => {} })
      .overrideProvider(RefreshTokensRepository)
      .useValue({})
      .overrideProvider(UsersRepository)
      .useValue({ currentPlan: async () => 'pro' })
      .overrideProvider(GuestSessionsRepository)
      .useValue({ touch: async () => '1' })
      .overrideProvider(AdminRepository)
      .useValue({})
      .overrideProvider(FeedbackRepository)
      .useValue({ insert: async () => '1' })
      .overrideProvider(SupportRepository)
      .useValue({ findByAgentConversation: async () => null, saveConversation: async () => '1' })
      .overrideProvider(HistoryRepository)
      .useValue({})
      .overrideProvider(FETCH_VIDEO_INFO)
      .useValue(fetchInfo)
      .overrideProvider(TRANSLATOR)
      .useValue(translator)
      .overrideProvider(AiResultsRepository)
      .useValue({ find: async () => null, save: async () => {} })
      .overrideProvider(AiUsageRepository)
      .useValue({ reserve: async () => '1', finish: async () => {} })
      .overrideProvider(AI_SETTINGS)
      .useValue({
        configured: true,
        provider: 'test',
        model: 'test',
      })
      .overrideProvider(TEXT_GENERATOR)
      .useValue(generate)
      .compile();
    app = moduleFixture.createNestApplication();
    setupApp(app);
    await app.init();
  });

  afterEach(async () => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    await app.close();
  });

  describe('GET /videos/transcript', () => {
    it('fetches once, then answers from storage', async () => {
      const first = await get('/videos/transcript', { url: URL }).expect(200);
      const second = await get('/videos/transcript', {
        url: 'jNQXAC9IVRw',
      }).expect(200);

      expect(first.body).toEqual({
        videoId: 'jNQXAC9IVRw',
        url: 'https://www.youtube.com/watch?v=jNQXAC9IVRw',
        title: 'A video',
        channelName: 'A channel',
        durationSeconds: 2,
        thumbnailUrl: null,
        language: 'en',
        languageCode: 'en',
        captionType: 'manual',
        source: 'youtube',
        segments: [
          { startMs: 0, endMs: 1000, text: 'Hello' },
          { startMs: 1000, endMs: 2000, text: 'world.' },
        ],
      });
      expect(second.body.source).toBe('database');
      expect(fetchInfo).toHaveBeenCalledOnce();
      expect(download).toHaveBeenCalledOnce();
    });

    it.each([{}, { url: 'https://example.com' }])(
      'answers 400 to %j',
      async (query) => {
        await get('/videos/transcript', query).expect(400);
        expect(fetchInfo).not.toHaveBeenCalled();
      },
    );

    it('answers 404 when there are no captions', async () => {
      fetchInfo.mockResolvedValue({ language: 'en' });

      await get('/videos/transcript', { url: URL }).expect(404);
    });

    it('answers 404 for an unavailable video', async () => {
      fetchInfo.mockRejectedValue(new Error('Video unavailable'));

      await get('/videos/transcript', { url: URL }).expect(404);
    });

    it('answers 503 when YouTube limits requests', async () => {
      download.mockResolvedValue(new Response('', { status: 429 }));

      const response = await get('/videos/transcript', { url: URL }).expect(
        503,
      );

      expect(response.body.retryAfterSeconds).toBeGreaterThan(0);
    });

    it('answers 502 to a broken caption file', async () => {
      download.mockResolvedValue(new Response('<html>'));

      await get('/videos/transcript', { url: URL }).expect(502);
    });
  });

  describe('GET /videos/transcript/translate', () => {
    it('returns translated sentences with timestamps', async () => {
      const response = await get('/videos/transcript/translate', {
        url: URL,
        to: 'my',
      }).expect(200);

      expect(response.body).toMatchObject({
        language: 'my',
        segments: [{ startMs: 0, endMs: 2000, text: 'မင်္ဂလာပါ။' }],
      });
      expect(translator).toHaveBeenCalledWith(['Hello world.'], 'en', 'my');
    });

    it.each([{ url: URL }, { url: URL, to: 'zz' }])(
      'answers 400 to %j',
      async (query) => {
        await get('/videos/transcript/translate', query).expect(400);
      },
    );

    it('answers 502 when translation fails', async () => {
      translator.mockRejectedValue(new Error('blocked'));

      await get('/videos/transcript/translate', { url: URL, to: 'my' }).expect(
        502,
      );
    });
  });

  describe('POST /ai', () => {
    it('returns what the user chose', async () => {
      const response = await ai({
        url: URL,
        type: 'summary',
        language: 'my',
      }).expect(200);

      expect(response.body).toEqual({
        videoId: 'jNQXAC9IVRw',
        type: 'summary',
        language: 'my',
        content: { text: 'A greeting.' },
      });
    });

    it.each([
      [
        'key_insights',
        { items: [{ text: 'A greeting', seconds: 0 }] },
        { items: [{ text: 'A greeting', startMs: 0 }] },
      ],
      [
        'structured_notes',
        { sections: [{ heading: 'Start', seconds: 0, points: ['Hi'] }] },
        { sections: [{ heading: 'Start', startMs: 0, points: ['Hi'] }] },
      ],
    ])('returns %s to a Pro user', async (type, answer, content) => {
      generate.mockResolvedValue(JSON.stringify(answer));

      const token = await app.get(JwtService).signAsync({ sub: '7' });
      const response = await aiAsPro({ url: URL, type }, token).expect(200);

      expect(response.body.content).toEqual(content);
    });

    it('answers 400 to an unknown type without calling the AI', async () => {
      await ai({ url: URL, type: 'poem' }).expect(400);
    });

    it('refuses key insights to a guest, before any AI call', async () => {
      await ai({ url: URL, type: 'key_insights' }).expect(403);
      expect(generate).not.toHaveBeenCalled();
    });

    it('refuses an AI request from a guest with no guest session', async () => {
      await request(app.getHttpServer())
        .post('/ai')
        .set('x-api-key', API_KEY)
        .send({ url: URL, type: 'summary' })
        .expect(400);
      expect(generate).not.toHaveBeenCalled();
    });

    it('answers 502 to an unusable AI answer', async () => {
      generate.mockResolvedValue('not json');

      await ai({ url: URL, type: 'summary' }).expect(502);
    });
  });
});
