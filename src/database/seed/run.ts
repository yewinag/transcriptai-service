import { Logger, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { DatabaseModule } from '../database.module.js';
import { assertLocalDatabase } from './assert-local.js';
import { assertStagingDatabase } from './assert-staging.js';
import { seedMockData } from './mock-data.js';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), DatabaseModule],
})
class SeedModule {}

const app = await NestFactory.createApplicationContext(SeedModule, {
  logger: ['error', 'warn', 'log'],
});
try {
  if (process.env.SEED_TARGET === 'staging') {
    assertStagingDatabase({
      host: process.env.DB_HOST,
      port: process.env.DB_PORT,
      dbName: process.env.DB_NAME,
      nodeEnv: process.env.NODE_ENV,
      seedTarget: process.env.SEED_TARGET,
    });
  } else {
    assertLocalDatabase(process.env.DB_HOST, process.env.NODE_ENV);
  }
  const dataSource = app.get<DataSource>(getDataSourceToken());
  const seeded = await dataSource.transaction(seedMockData);
  new Logger('Seed').log(
    seeded ? 'Mock data added.' : 'Mock data already present; nothing changed.',
  );
} finally {
  await app.close();
}
