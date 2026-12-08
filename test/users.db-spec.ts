// Live test: writes one temporary user, then removes it.
import { randomBytes } from 'node:crypto';
import { ConfigModule } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { DatabaseModule } from './../src/database/database.module.js';
import { assertLocalDatabase } from './../src/database/seed/assert-local.js';
import { User } from './../src/users/entities/user.entity.js';
import { UsersRepository } from './../src/users/users.repository.js';

describe('UsersRepository (live MySQL)', () => {
  const email = `test-${randomBytes(8).toString('hex')}@example.com`;
  let moduleRef: TestingModule;
  let dataSource: DataSource;
  let repository: UsersRepository;

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [ConfigModule.forRoot({ isGlobal: true }), DatabaseModule],
      providers: [UsersRepository],
    }).compile();
    assertLocalDatabase(process.env.DB_HOST, process.env.NODE_ENV);
    dataSource = moduleRef.get<DataSource>(getDataSourceToken());
    repository = moduleRef.get(UsersRepository);
  });

  afterAll(async () => {
    await dataSource?.manager.delete(User, { email });
    await moduleRef?.close();
  });

  it('creates a user once and reads it back', async () => {
    expect(await repository.findForLogin(email)).toBeNull();

    const created = await repository.create(email, 'a-hash', 'Silent Fox');
    expect(created).toEqual({
      id: expect.any(String),
      email,
      name: 'Silent Fox',
      provider: 'email',
      emailVerified: false,
      lastLoginAt: null,
      createdAt: expect.any(Date),
    });
    expect(await repository.create(email, 'other-hash', 'Ghost')).toBeNull();

    expect(await repository.findForLogin(email)).toEqual({
      user: created,
      passwordHash: 'a-hash',
    });
    // The hash must not leak through the ordinary read.
    expect(await repository.findById(created!.id)).toEqual(created);

    const loggedIn = await repository.recordLogin(created!.id);
    expect(Date.now() - loggedIn!.lastLoginAt!.getTime()).toBeLessThan(60_000);

    expect(await repository.updateName(created!.id, 'မင်းသူ 🥷')).toEqual({
      ...loggedIn,
      name: 'မင်းသူ 🥷',
    });
  });
});
