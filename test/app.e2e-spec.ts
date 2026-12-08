import { AiResultsRepository } from './../src/ai/ai-results.repository.js';
import { AiUsageRepository } from './../src/ai/ai-usage.repository.js';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, Module } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { TranscriptRepository } from './../src/transcript/transcript.repository.js';
import { VideosRepository } from './../src/videos/videos.repository.js';
import { HistoryRepository } from './../src/history/history.repository.js';
import { RefreshTokensRepository } from './../src/auth/refresh-tokens.repository.js';
import { UsersRepository } from './../src/users/users.repository.js';
import { GuestSessionsRepository } from './../src/users/guest-sessions.repository.js';
import { AdminRepository } from './../src/admin/admin.repository.js';
import { FeedbackRepository } from './../src/feedback/feedback.repository.js';
import { SupportRepository } from './../src/support/support.repository.js';
import { setupApp } from './../src/app.setup.js';
import { DatabaseModule } from './../src/database/database.module.js';

@Module({})
class NoDatabaseModule {}

const API_KEY = 'test-key-'.padEnd(32, 'x');

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    vi.stubEnv('API_KEY', API_KEY);
    vi.stubEnv('JWT_SECRET', 'test-secret-'.padEnd(32, 'x'));
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideModule(DatabaseModule)
      .useModule(NoDatabaseModule)
      .overrideProvider(TranscriptRepository)
      .useValue({})
      .overrideProvider(VideosRepository)
      .useValue({})
      .overrideProvider(RefreshTokensRepository)
      .useValue({})
      .overrideProvider(UsersRepository)
      .useValue({})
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
      .overrideProvider(AiUsageRepository)
      .useValue({})
      .overrideProvider(AiResultsRepository)
      .useValue({})
      .compile();

    app = moduleFixture.createNestApplication();
    setupApp(app);
    await app.init();
  });

  it('/ (GET)', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect('Hello World!');
  });

  it('allows the frontend origin', () => {
    return request(app.getHttpServer())
      .options('/videos/transcript')
      .set('Origin', 'http://localhost:3000')
      .set('Access-Control-Request-Method', 'POST')
      .expect(204)
      .expect('Access-Control-Allow-Origin', 'http://localhost:3000');
  });

  it('does not allow other origins', async () => {
    const response = await request(app.getHttpServer())
      .get('/')
      .set('Origin', 'http://evil.example');

    expect(response.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('serves the OpenAPI document', async () => {
    const response = await request(app.getHttpServer())
      .get('/docs-json')
      .expect(200);

    expect(response.body.info.title).toBe('TranscriptAI API');
  });

  it('rejects a transcript request without a YouTube video', () => {
    return request(app.getHttpServer())
      .get('/videos/transcript')
      .set('x-api-key', API_KEY)
      .expect(400);
  });

  it.each(['/videos/transcript', '/videos/transcript/translate'])(
    'refuses %s without the API key',
    (path) => {
      return request(app.getHttpServer()).get(path).expect(401);
    },
  );

  it('refuses /feedback without the API key', () => {
    return request(app.getHttpServer()).post('/feedback').send({}).expect(401);
  });

  it('asks for a guest session before saving feedback from a browser with none', () => {
    return request(app.getHttpServer())
      .post('/feedback')
      .set('x-api-key', API_KEY)
      .send({ page: 'contact', rating: 5, title: 'Great', description: 'Works well.' })
      .expect(400);
  });

  it('saves feedback from a guest browser session', () => {
    return request(app.getHttpServer())
      .post('/feedback')
      .set('x-api-key', API_KEY)
      .set('x-guest-session', 'a'.repeat(43))
      .send({ page: 'contact', rating: 5, title: 'Great', description: 'Works well.' })
      .expect(201);
  });

  it('refuses /support/conversations without the API key', () => {
    return request(app.getHttpServer()).post('/support/conversations').send({}).expect(401);
  });

  it('asks for a guest session before saving a chat from a browser with none', () => {
    return request(app.getHttpServer())
      .post('/support/conversations')
      .set('x-api-key', API_KEY)
      .send({ messages: [{ role: 'customer', content: 'Hello' }] })
      .expect(400);
  });

  it('saves a finished chat from a guest browser session', () => {
    return request(app.getHttpServer())
      .post('/support/conversations')
      .set('x-api-key', API_KEY)
      .set('x-guest-session', 'a'.repeat(43))
      .send({ agentConversationId: 'agent-e2e', messages: [{ role: 'customer', content: 'Hello' }, { role: 'agent', content: 'Hi' }] })
      .expect(200);
  });

  it('refuses /ai with a wrong API key', () => {
    return request(app.getHttpServer())
      .post('/ai')
      .set('x-api-key', 'wrong')
      .expect(401);
  });

  it('lets the browser preflight through and allows the key header', () => {
    return request(app.getHttpServer())
      .options('/videos/transcript')
      .set('Origin', 'http://localhost:3000')
      .set('Access-Control-Request-Method', 'GET')
      .set('Access-Control-Request-Headers', 'x-api-key')
      .expect(204)
      .expect('Access-Control-Allow-Headers', 'x-api-key');
  });

  it('hides the API description in production', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    const moduleFixture = await Test.createTestingModule({}).compile();
    const production = moduleFixture.createNestApplication();
    setupApp(production);
    await production.init();

    await request(production.getHttpServer()).get('/docs-json').expect(404);
    await production.close();
  });

  afterEach(async () => {
    vi.unstubAllEnvs();
    await app.close();
  });
});
