// Live test: compares the entities with the real tables, so drift from the
// TypeORM migrations is caught.
import { Test, TestingModule } from '@nestjs/testing';
import { ConfigModule } from '@nestjs/config';
import { getDataSourceToken } from '@nestjs/typeorm';
import { DataSource, type EntityMetadata } from 'typeorm';
import { DatabaseModule } from './../src/database/database.module.js';
import { ENTITIES } from './../src/database/entities.js';

// Added by ProductTables1765000000004, which a database may not have applied yet.
const PRODUCT_TABLES = [
  'users',
  'guest_sessions',
  'video_requests',
  'video_ai_outputs',
  'user_collections',
  'collection_items',
  'background_jobs',
];
const PRODUCT_MIGRATION = 'ProductTables1765000000004';

function describeEntity(metadata: EntityMetadata) {
  return metadata.columns
    .map((column) => ({
      name: column.databaseName,
      type: String(column.type),
      unsigned: column.unsigned,
      nullable: column.isNullable,
      primary: column.isPrimary,
      length: ['char', 'varchar'].includes(String(column.type))
        ? Number(column.length)
        : null,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

async function describeTable(dataSource: DataSource, table: string) {
  const rows: Record<string, string | number | null>[] = await dataSource.query(
    `SELECT COLUMN_NAME AS name, DATA_TYPE AS type, COLUMN_TYPE AS fullType,
            IS_NULLABLE AS nullable, COLUMN_KEY AS columnKey,
            CHARACTER_MAXIMUM_LENGTH AS length
       FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?`,
    [table],
  );
  return rows
    .map((row) => ({
      name: String(row.name),
      type: String(row.type),
      unsigned: String(row.fullType).includes('unsigned'),
      nullable: row.nullable === 'YES',
      primary: row.columnKey === 'PRI',
      length: ['char', 'varchar'].includes(String(row.type))
        ? Number(row.length)
        : null,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

describe('Entities match the database schema', () => {
  let moduleRef: TestingModule;
  let dataSource: DataSource;

  beforeAll(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [ConfigModule.forRoot({ isGlobal: true }), DatabaseModule],
    }).compile();
    dataSource = moduleRef.get<DataSource>(getDataSourceToken());
  });

  afterAll(async () => {
    await moduleRef?.close();
  });

  const cases = ENTITIES.map((entity) => ({ table: entity.name, entity }));

  it.for(cases)('$table', async ({ entity }, { skip }) => {
    const metadata = dataSource.getMetadata(entity);
    const actual = await describeTable(dataSource, metadata.tableName);

    if (actual.length === 0 && PRODUCT_TABLES.includes(metadata.tableName)) {
      const applied: { name: string }[] = await dataSource.query(
        'SELECT name FROM migrations',
      );
      skip(
        !applied.some((row) => row.name === PRODUCT_MIGRATION),
        'product migration not applied',
      );
    }

    expect(describeEntity(metadata)).toEqual(actual);
  });
});
