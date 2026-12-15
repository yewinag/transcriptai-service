// Live test: writes temporary usage rows and a temporary user, then removes them.
import { randomBytes } from 'node:crypto';
import { ConfigModule } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { AiUsageRepository } from './../src/ai/ai-usage.repository.js';
import { AiUsageLog } from './../src/ai/entities/ai-usage-log.entity.js';
import { DatabaseModule } from './../src/database/database.module.js';
import { assertLocalDatabase } from './../src/database/seed/assert-local.js';

describe('AiUsageRepository (live MySQL)', () => {
  const provider = `test-${randomBytes(8).toString('hex')}`;
  let moduleRef: TestingModule;
  let dataSource: DataSource;
  let repository: AiUsageRepository;
  let userId: string;

  const call = () => ({
    userId,
    guestSessionId: null,
    youtubeVideoId: 'no-such-vid',
    feature: 'summary',
    outputLanguage: 'en',
    provider,
    model: 'test',
  });

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [ConfigModule.forRoot({ isGlobal: true }), DatabaseModule],
      providers: [AiUsageRepository],
    }).compile();
    assertLocalDatabase(process.env.DB_HOST, process.env.NODE_ENV);
    dataSource = moduleRef.get<DataSource>(getDataSourceToken());
    repository = moduleRef.get(AiUsageRepository);
    const { insertId } = (await dataSource.query(
      'INSERT INTO users (email) VALUES (?)',
      [`ai-usage-${randomBytes(6).toString('hex')}@example.test`],
    )) as { insertId: number };
    userId = String(insertId);
  });

  afterEach(async () => {
    await dataSource.manager.delete(AiUsageLog, { provider });
  });

  afterAll(async () => {
    await dataSource.query('DELETE FROM users WHERE id = ?', [userId]);
    await moduleRef?.close();
  });

  it('records a request and how it ended', async () => {
    const id = await repository.reserve(call(), 1);
    await repository.finish(id!, {
      status: 'succeeded',
      inputTokens: 10,
      outputTokens: 2,
      durationMs: 30,
    });

    const row = await dataSource.manager.findOneByOrFail(AiUsageLog, { id: id! });
    expect(row).toMatchObject({
      userId,
      status: 'succeeded',
      inputTokens: 10,
      outputTokens: 2,
    });
  });

  it('counts each guest session on its own', async () => {
    const { insertId } = (await dataSource.query(
      'INSERT INTO guest_sessions (token_hash, last_seen_at, expires_at) VALUES (?, UTC_TIMESTAMP(), UTC_TIMESTAMP() + INTERVAL 7 DAY)',
      [randomBytes(32).toString('hex')],
    )) as { insertId: number };
    const guest = { userId: null, guestSessionId: String(insertId), youtubeVideoId: 'no-such-vid', feature: 'summary', outputLanguage: 'en', provider, model: 'test' };
    try {
      expect(await repository.reserve(guest, 1)).not.toBeNull();
      expect(await repository.reserve(guest, 1)).toBeNull();
      // The signed-in user's requests do not use the guest's allowance.
      expect(await repository.reserve(call(), 1)).not.toBeNull();
    } finally {
      await dataSource.manager.delete(AiUsageLog, { provider });
      await dataSource.query('DELETE FROM guest_sessions WHERE id = ?', [insertId]);
    }
  });

  it('stops at the limit for one account', async () => {
    expect(await repository.reserve(call(), 2)).not.toBeNull();
    expect(await repository.reserve(call(), 2)).not.toBeNull();
    expect(await repository.reserve(call(), 2)).toBeNull();
  });

  it('never goes past the limit, even for requests at once', async () => {
    const results = await Promise.all(
      Array.from({ length: 6 }, () => repository.reserve(call(), 3)),
    );

    expect(results.filter((id) => id !== null)).toHaveLength(3);
  });

  it('counts each AI feature in its own limit', async () => {
    // Summary uses up its limit; key insights still has its own.
    expect(await repository.reserve(call(), 1)).not.toBeNull();
    expect(await repository.reserve(call(), 1)).toBeNull();
    expect(await repository.reserve({ ...call(), feature: 'key_insights' }, 1)).not.toBeNull();
  });

  it('does not count a failed request', async () => {
    const id = await repository.reserve(call(), 1);
    await repository.finish(id!, { status: 'failed', errorCode: 'busy', durationMs: 5 });

    expect(await repository.reserve(call(), 1)).not.toBeNull();
  });

  it('starts a new window once the first request is more than 24 hours old', async () => {
    // created_at is set by MySQL on insert, so back-date it with SQL.
    await dataSource.query(
      'INSERT INTO ai_usage_logs (user_id, feature, output_language, provider, model, status, duration_ms, created_at) ' +
        'VALUES (?, ?, ?, ?, ?, ?, ?, UTC_TIMESTAMP() - INTERVAL 25 HOUR)',
      [userId, 'summary', 'en', provider, 'test', 'succeeded', 1],
    );

    expect(await repository.reserve(call(), 1)).not.toBeNull();
    expect(await repository.reserve(call(), 1)).toBeNull();
  });
});
