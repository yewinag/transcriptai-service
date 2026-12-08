// Live test: needs a running MySQL 8 configured through DB_* variables or .env.
import { Test, TestingModule } from '@nestjs/testing';
import { ConfigModule } from '@nestjs/config';
import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { DatabaseModule } from './../src/database/database.module.js';

describe('DatabaseModule (live MySQL)', () => {
  let moduleRef: TestingModule;

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [ConfigModule.forRoot({ isGlobal: true }), DatabaseModule],
    }).compile();
  });

  afterAll(async () => {
    await moduleRef?.close();
  });

  it('connects with the required collation and time zone', async () => {
    const dataSource = moduleRef.get<DataSource>(getDataSourceToken());
    const [session] = await dataSource.query(
      'SELECT @@collation_connection AS collation, @@session.time_zone AS zone',
    );

    expect(session).toEqual({ collation: 'utf8mb4_0900_bin', zone: '+00:00' });
  });
});
