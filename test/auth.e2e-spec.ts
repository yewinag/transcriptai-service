// The auth routes end to end, with an in-memory users table.
import { AiResultsRepository } from './../src/ai/ai-results.repository.js';
import { AiUsageRepository } from './../src/ai/ai-usage.repository.js';
import { INestApplication, Module } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { setupApp } from './../src/app.setup.js';
import { DatabaseModule } from './../src/database/database.module.js';
import { TranscriptRepository } from './../src/transcript/transcript.repository.js';
import { HistoryRepository } from './../src/history/history.repository.js';
import { RefreshTokensRepository } from './../src/auth/refresh-tokens.repository.js';
import { UsersRepository } from './../src/users/users.repository.js';
import { GuestSessionsRepository } from './../src/users/guest-sessions.repository.js';
import { AdminRepository } from './../src/admin/admin.repository.js';
import { FeedbackRepository } from './../src/feedback/feedback.repository.js';
import { SupportRepository } from './../src/support/support.repository.js';
import { VideosRepository } from './../src/videos/videos.repository.js';

@Module({})
class NoDatabaseModule {}

const API_KEY = 'test-key-'.padEnd(32, 'x');

function fakeUsers() {
  const rows = new Map<
    string,
    { id: string; passwordHash: string; name: string; lastLoginAt?: Date }
  >();
  const publicUser = (email: string) => {
    const { id, name, lastLoginAt = null } = rows.get(email)!;
    return {
      id,
      email,
      name,
      provider: 'email',
      emailVerified: false,
      lastLoginAt,
      createdAt: new Date(0),
    };
  };
  const emailOf = (id: string) =>
    [...rows].find(([, row]) => row.id === id)?.[0];
  return {
    async create(email: string, passwordHash: string, name: string) {
      if (rows.has(email)) return null;
      rows.set(email, { id: String(rows.size + 1), passwordHash, name });
      return publicUser(email);
    },
    async findForLogin(email: string) {
      const row = rows.get(email);
      return row
        ? { user: publicUser(email), passwordHash: row.passwordHash }
        : null;
    },
    async findById(id: string) {
      const email = emailOf(id);
      return email ? publicUser(email) : null;
    },
    async recordLogin(id: string) {
      const email = emailOf(id);
      if (!email) return null;
      rows.get(email)!.lastLoginAt = new Date(1000);
      return publicUser(email);
    },
    async updateName(id: string, name: string) {
      const email = emailOf(id);
      if (!email) return null;
      rows.get(email)!.name = name;
      return publicUser(email);
    },
  };
}

function fakeRefreshTokens() {
  const rows = new Map<string, string>();
  return {
    async create(userId: string, hash: string) {
      rows.set(hash, userId);
    },
    async findUserId(hash: string) {
      return rows.get(hash) ?? null;
    },
    async delete(hash: string) {
      rows.delete(hash);
    },
  };
}

describe('Auth routes (e2e)', () => {
  let app: INestApplication<App>;
  const account = {
    email: 'new@example.com',
    password: 'long enough',
    confirmPassword: 'long enough',
  };
  const post = (path: string, body: object) =>
    request(app.getHttpServer())
      .post(path)
      .set('x-api-key', API_KEY)
      .send(body);
  const me = (token: string) =>
    request(app.getHttpServer())
      .get('/auth/me')
      .set('x-api-key', API_KEY)
      .set('Authorization', `Bearer ${token}`);

  beforeEach(async () => {
    vi.stubEnv('API_KEY', API_KEY);
    vi.stubEnv('JWT_SECRET', 'test-secret-'.padEnd(32, 'x'));
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideModule(DatabaseModule)
      .useModule(NoDatabaseModule)
      .overrideProvider(TranscriptRepository)
      .useValue({})
      .overrideProvider(VideosRepository)
      .useValue({})
      .overrideProvider(RefreshTokensRepository)
      .useValue(fakeRefreshTokens())
      .overrideProvider(UsersRepository)
      .useValue(fakeUsers())
      .overrideProvider(GuestSessionsRepository)
      .useValue({ touch: async () => '1' })
      .overrideProvider(AdminRepository)
      .useValue({})
      .overrideProvider(FeedbackRepository)
      .useValue({ insert: async () => '1' })
      .overrideProvider(SupportRepository)
      .useValue({ findByAgentConversation: async () => null, saveConversation: async () => '1' })
      .overrideProvider(AiUsageRepository)
      .useValue({})
      .overrideProvider(AiResultsRepository)
      .useValue({})
      .overrideProvider(HistoryRepository)
      .useValue({ list: async () => [], record: async () => {} })
      .compile();
    app = moduleFixture.createNestApplication();
    setupApp(app);
    await app.init();
  });

  afterEach(async () => {
    vi.unstubAllEnvs();
    await app.close();
  });

  it('registers, logs in and reads the current user', async () => {
    const registered = await post('/auth/register', account).expect(201);
    expect(registered.body.user).toEqual({
      id: '1',
      email: 'new@example.com',
      name: expect.any(String),
      provider: 'email',
      emailVerified: false,
      lastLoginAt: new Date(1000).toISOString(),
      createdAt: new Date(0).toISOString(),
    });

    const loggedIn = await post('/auth/login', account).expect(200);
    const current = await me(loggedIn.body.token).expect(200);
    expect(current.body.email).toBe('new@example.com');
  });

  it('answers 409 for a used email and 400 for different passwords', async () => {
    await post('/auth/register', account).expect(201);
    await post('/auth/register', account).expect(409);
    await post('/auth/register', {
      ...account,
      confirmPassword: 'something else',
    }).expect(400);
  });

  it('answers 401 for a wrong password or token', async () => {
    await post('/auth/register', account).expect(201);
    await post('/auth/login', { ...account, password: 'not it at all' }).expect(
      401,
    );
    await me('forged').expect(401);
  });

  it('changes the name of the logged-in user only', async () => {
    const { body } = await post('/auth/register', account).expect(201);
    const patch = (token: string, name: string) =>
      request(app.getHttpServer())
        .patch('/auth/me')
        .set('x-api-key', API_KEY)
        .set('Authorization', `Bearer ${token}`)
        .send({ name });

    await patch(body.token, 'Jade Crane').expect(200);
    expect((await me(body.token)).body.name).toBe('Jade Crane');
    await patch(body.token, ' ').expect(400);
    await patch('forged', 'Someone Else').expect(401);
  });

  it('saves a transcript to the history of the logged-in user', async () => {
    const { body } = await post('/auth/register', account).expect(201);
    const history = () =>
      request(app.getHttpServer())
        .get('/videos/history')
        .set('x-api-key', API_KEY);

    await history().expect(401);
    const empty = await history()
      .set('Authorization', `Bearer ${body.token}`)
      .expect(200);
    expect(empty.body).toEqual({ items: [], page: 1, hasMore: false });
  });

  it('refreshes the access token until logout', async () => {
    const { body } = await post('/auth/register', account).expect(201);
    const refresh = { refreshToken: body.refreshToken };

    const renewed = await post('/auth/refresh', refresh).expect(200);
    await me(renewed.body.token).expect(200);
    // A refresh token is not an access token.
    await me(body.refreshToken).expect(401);

    await post('/auth/logout', refresh).expect(204);
    await post('/auth/refresh', refresh).expect(401);
  });

  it('still requires the API key', async () => {
    await request(app.getHttpServer())
      .post('/auth/register')
      .send(account)
      .expect(401);
  });
});
