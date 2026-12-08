// Live test: creates and removes temporary guest sessions.
import { randomBytes } from 'node:crypto';
import { ConfigModule } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { GuestSession } from './../src/users/entities/guest-session.entity.js';
import { GuestSessionsRepository } from './../src/users/guest-sessions.repository.js';
import { hashGuestToken } from './../src/users/functions/guest-token.js';
import { DatabaseModule } from './../src/database/database.module.js';
import { assertLocalDatabase } from './../src/database/seed/assert-local.js';

describe('GuestSessionsRepository (live MySQL)', () => {
  const token = () => randomBytes(32).toString('base64url');
  const made: string[] = [];
  let moduleRef: TestingModule;
  let dataSource: DataSource;
  let repository: GuestSessionsRepository;

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [ConfigModule.forRoot({ isGlobal: true }), DatabaseModule],
      providers: [GuestSessionsRepository],
    }).compile();
    assertLocalDatabase(process.env.DB_HOST, process.env.NODE_ENV);
    dataSource = moduleRef.get<DataSource>(getDataSourceToken());
    repository = moduleRef.get(GuestSessionsRepository);
  });

  afterAll(async () => {
    for (const t of made) {
      await dataSource.manager.delete(GuestSession, { tokenHash: hashGuestToken(t) });
    }
    await moduleRef?.close();
  });

  it('starts a guest session once and returns the same id after that', async () => {
    const t = token();
    made.push(t);

    const first = await repository.touch(t);
    const again = await repository.touch(t);

    expect(again).toBe(first);
    const row = await dataSource.manager.findOneByOrFail(GuestSession, {
      tokenHash: hashGuestToken(t),
    });
    expect(row.id).toBe(first);
  });

  it('gives each browser its own guest session', async () => {
    const a = token();
    const b = token();
    made.push(a, b);

    expect(await repository.touch(a)).not.toBe(await repository.touch(b));
  });

  it('stores only the digest of the token', async () => {
    const t = token();
    made.push(t);
    await repository.touch(t);

    const rows = await dataSource.query('SELECT token_hash FROM guest_sessions WHERE token_hash = ?', [
      hashGuestToken(t),
    ]);
    expect(rows).toHaveLength(1);
    expect(JSON.stringify(await dataSource.query('SELECT * FROM guest_sessions WHERE token_hash = ?', [
      hashGuestToken(t),
    ]))).not.toContain(t);
  });
});
