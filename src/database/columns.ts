// Column definitions shared by the entities. The schema itself is owned by the
// Schema: the TypeORM migrations in src/database/migrations.
import type { ColumnOptions } from 'typeorm';

// Composite primary keys declare their columns inline: @PrimaryColumn rejects
// these helpers' possibly-nullable type.
type Extra = Omit<ColumnOptions, 'name' | 'type' | 'length' | 'unsigned'>;

export const PRIMARY_ID = {
  name: 'id',
  type: 'bigint',
  unsigned: true,
} as const;

// BIGINT UNSIGNED is read as a string so large ids never lose precision.
export const ubigint = (name: string, extra?: Extra) => ({
  ...extra,
  name,
  type: 'bigint' as const,
  unsigned: true,
});

export const uint = (name: string, extra?: Extra) => ({
  ...extra,
  name,
  type: 'int' as const,
  unsigned: true,
});

export const varchar = (name: string, length: number, extra?: Extra) => ({
  ...extra,
  name,
  type: 'varchar' as const,
  length,
});

export const char = (name: string, length: number, extra?: Extra) => ({
  ...extra,
  name,
  type: 'char' as const,
  length,
});

export const datetime = (name: string, extra?: Extra) => ({
  ...extra,
  name,
  type: 'datetime' as const,
});

// Filled in by MySQL (defaults, ON UPDATE, generated columns): never written.
export const READ_ONLY = { insert: false, update: false } as const;
