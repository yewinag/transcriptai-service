// Schema migrations. Usage (after `npm run build`):
//   npm run migration:run      apply every pending migration
//   npm run migration:revert   undo the last applied migration
//   npm run migration:status   list migrations and whether each is applied
// Reads the DB_* values from .env, like the other database scripts.
import { Logger, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { DatabaseModule } from './database.module.js';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), DatabaseModule],
})
class MigrateModule {}

const COMMANDS = ['run', 'revert', 'status'] as const;
type Command = (typeof COMMANDS)[number];

const command = process.argv[2] as Command | undefined;
if (!command || !COMMANDS.includes(command)) {
  console.error(`Usage: node dist/database/migrate.js <${COMMANDS.join('|')}>`);
  process.exit(1);
}

const logger = new Logger('Migrate');
const app = await NestFactory.createApplicationContext(MigrateModule, {
  logger: ['error', 'warn', 'log'],
});

try {
  const dataSource = app.get<DataSource>(getDataSourceToken());

  if (command === 'run') {
    const applied = await dataSource.runMigrations({ transaction: 'each' });
    logger.log(
      applied.length === 0
        ? 'No pending migrations.'
        : `Applied ${applied.length} migration(s): ${applied.map((m) => m.name).join(', ')}`,
    );
  } else if (command === 'revert') {
    await dataSource.undoLastMigration({ transaction: 'each' });
    logger.log('Reverted the last applied migration.');
  } else {
    const pending = await dataSource.showMigrations();
    logger.log(
      pending ? 'Pending migrations exist. Run migration:run.' : 'Schema is up to date.',
    );
  }
} finally {
  await app.close();
}
