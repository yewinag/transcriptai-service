import type { TypeOrmModuleOptions } from '@nestjs/typeorm';
import mysql, { type PoolOptions } from 'mysql2';
import { ENTITIES } from './entities.js';
import { MIGRATIONS } from './migrations/index.js';

type ReadEnv = (key: string) => string | undefined;

function required(get: ReadEnv, key: string): string {
  const value = get(key);
  if (!value) {
    throw new Error(`Missing required environment variable ${key}.`);
  }
  return value;
}

function parsePort(value = '3306'): number {
  const port = Number(value);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('DB_PORT must be a port number between 1 and 65535.');
  }
  return port;
}

// Session settings for every connection: tables use utf8mb4_0900_bin and column
// defaults must be UTC. The collation is set here because mysql2 cannot request
// it during the handshake.
const SESSION_SQL = [
  'SET NAMES utf8mb4 COLLATE utf8mb4_0900_bin',
  "SET time_zone = '+00:00'",
];

function createSessionPool(options: PoolOptions) {
  const pool = mysql.createPool({ ...options, allowPublicKeyRetrieval: true });
  pool.on('connection', (connection) => {
    // Queued ahead of any application query on this connection.
    for (const sql of SESSION_SQL) {
      connection.query(sql, (error) => {
        // Never reuse a connection with the wrong session settings.
        if (error) connection.destroy();
      });
    }
  });
  return pool;
}

export function databaseOptions(get: ReadEnv): TypeOrmModuleOptions {
  return {
    type: 'mysql',
    driver: { createPool: createSessionPool },
    host: required(get, 'DB_HOST'),
    port: parsePort(get('DB_PORT')),
    username: required(get, 'DB_USER'),
    password: required(get, 'DB_PASSWORD'),
    database: required(get, 'DB_NAME'),
    // Encrypts the connection (needed for MySQL 8's caching_sha2_password when
    // the server is not on localhost). The server certificate is self-signed,
    // so it is not verified. Set DB_SSL=true only where the server supports TLS.
    ssl: get('DB_SSL') === 'true' ? { rejectUnauthorized: false } : undefined,
    charset: 'utf8mb4_unicode_ci',
    timezone: 'Z',
    entities: ENTITIES,
    // The schema is owned by the TypeORM migrations in ./migrations. They run
    // explicitly (npm run migration:run), never on app start.
    synchronize: false,
    migrations: MIGRATIONS,
    migrationsRun: false,
  };
}
