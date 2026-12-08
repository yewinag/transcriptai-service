// Live test: makes temporary users, then removes them. Skipped if the database
// already has a super admin, which must not be touched.
import { randomBytes } from 'node:crypto';
import { ConfigModule } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource, In } from 'typeorm';
import { verifyPassword } from './../src/auth/functions/password.js';
import { createAdmin } from './../src/database/admin/create-admin.js';
import { DatabaseModule } from './../src/database/database.module.js';
import { assertLocalDatabase } from './../src/database/seed/assert-local.js';
import { User } from './../src/users/entities/user.entity.js';
import { UsersRepository } from './../src/users/users.repository.js';

describe('createAdmin (live MySQL)', () => {
  const email = () => `test-${randomBytes(8).toString('hex')}@example.com`;
  const [first, second, third] = [email(), email(), email()];
  let moduleRef: TestingModule;
  let dataSource: DataSource;
  let users: UsersRepository;
  let hasRealAdmin = false;

  const stored = (address: string) =>
    dataSource.getRepository(User).findOne({
      where: { email: address },
      select: { id: true, role: true, passwordHash: true },
    });

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [ConfigModule.forRoot({ isGlobal: true }), DatabaseModule],
      providers: [UsersRepository],
    }).compile();
    assertLocalDatabase(process.env.DB_HOST, process.env.NODE_ENV);
    dataSource = moduleRef.get<DataSource>(getDataSourceToken());
    users = moduleRef.get(UsersRepository);
    hasRealAdmin = await dataSource
      .getRepository(User)
      .existsBy({ role: 'admin' });
  });

  afterAll(async () => {
    await dataSource?.manager.delete(User, {
      email: In([first, second, third]),
    });
    await moduleRef?.close();
  });

  it('creates super admins by script, and a repeat run changes the password', async ({ skip }) => {
    skip(hasRealAdmin, 'this database already has an admin');

    await expect(
      createAdmin(dataSource, { email: first, password: 'first-secret' }),
    ).resolves.toBe('created');
    await expect(
      createAdmin(dataSource, { email: second, password: 'other-secret' }),
    ).resolves.toBe('created');
    await expect(
      createAdmin(dataSource, { email: first, password: 'next-secret' }),
    ).resolves.toBe('password_changed');

    const admin = await stored(first);
    expect(admin?.role).toBe('admin');
    expect(await verifyPassword('next-secret', admin!.passwordHash!)).toBe(true);
    expect((await stored(second))?.role).toBe('admin');
  });

  it('takes over an existing account with a new password', async ({ skip }) => {
    skip(hasRealAdmin, 'this database already has an admin');
    await users.create(third, 'old-hash', 'Third');
    expect((await stored(third))?.role).toBe('user');

    await expect(
      createAdmin(dataSource, { email: third, password: 'third-secret' }),
    ).resolves.toBe('promoted');

    const admin = await stored(third);
    expect(admin?.role).toBe('admin');
    expect(await verifyPassword('third-secret', admin!.passwordHash!)).toBe(true);
  });
});
