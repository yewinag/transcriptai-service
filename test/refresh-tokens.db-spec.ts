// Live test: writes a temporary user and tokens, then removes them.
import { randomBytes } from 'node:crypto';
import { ConfigModule } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { RefreshToken } from './../src/auth/entities/refresh-token.entity.js';
import {
  hashRefreshToken,
  newRefreshToken,
} from './../src/auth/functions/refresh-token.js';
import { RefreshTokensRepository } from './../src/auth/refresh-tokens.repository.js';
import { DatabaseModule } from './../src/database/database.module.js';
import { assertLocalDatabase } from './../src/database/seed/assert-local.js';
import { User } from './../src/users/entities/user.entity.js';

describe('RefreshTokensRepository (live MySQL)', () => {
  const email = `test-${randomBytes(8).toString('hex')}@example.com`;
  const hour = 60 * 60 * 1000;
  let moduleRef: TestingModule;
  let dataSource: DataSource;
  let repository: RefreshTokensRepository;
  let userId: string;

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [ConfigModule.forRoot({ isGlobal: true }), DatabaseModule],
      providers: [RefreshTokensRepository],
    }).compile();
    assertLocalDatabase(process.env.DB_HOST, process.env.NODE_ENV);
    dataSource = moduleRef.get<DataSource>(getDataSourceToken());
    repository = moduleRef.get(RefreshTokensRepository);
    const { identifiers } = await dataSource.manager.insert(User, { email });
    userId = String(identifiers[0].id);
  });

  afterAll(async () => {
    // The user's tokens are deleted with the user.
    await dataSource?.manager.delete(User, { email });
    await moduleRef?.close();
  });

  it('finds a valid token only, until it is deleted', async () => {
    const valid = hashRefreshToken(newRefreshToken());
    const expired = hashRefreshToken(newRefreshToken());
    await repository.create(userId, expired, new Date(Date.now() - hour));
    expect(await repository.findUserId(expired)).toBeNull();

    // Creating the next one clears out the expired one.
    await repository.create(userId, valid, new Date(Date.now() + hour));
    expect(await dataSource.manager.countBy(RefreshToken, { userId })).toBe(1);
    expect(await repository.findUserId(valid)).toBe(userId);

    await repository.delete(valid);
    expect(await repository.findUserId(valid)).toBeNull();
  });
});
