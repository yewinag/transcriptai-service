import { assertStagingDatabase, type SeedEnv } from './assert-staging.js';

const staging: SeedEnv = {
  host: '127.0.0.1',
  port: '9470',
  dbName: 'transcriptai',
  nodeEnv: undefined,
  seedTarget: 'staging',
};

describe('assertStagingDatabase', () => {
  it('allows the staging proxy with the staging database', () => {
    expect(() => assertStagingDatabase(staging)).not.toThrow();
  });

  it('refuses the production proxy port', () => {
    expect(() => assertStagingDatabase({ ...staging, port: '9471' })).toThrow(
      'Refusing to seed staging',
    );
  });

  it('refuses the local Docker port', () => {
    expect(() => assertStagingDatabase({ ...staging, port: '3307' })).toThrow(
      'DB_PORT must be 9470',
    );
  });

  it('refuses without an explicit SEED_TARGET=staging', () => {
    expect(() =>
      assertStagingDatabase({ ...staging, seedTarget: undefined }),
    ).toThrow('SEED_TARGET must be "staging"');
  });

  it('refuses a non-local host', () => {
    expect(() =>
      assertStagingDatabase({ ...staging, host: 'db.example.com' }),
    ).toThrow('DB_HOST must be 127.0.0.1');
  });

  it('refuses a different database name', () => {
    expect(() =>
      assertStagingDatabase({ ...staging, dbName: 'transcriptai_prod' }),
    ).toThrow('DB_NAME must be transcriptai');
  });

  it('refuses when NODE_ENV is production', () => {
    expect(() =>
      assertStagingDatabase({ ...staging, nodeEnv: 'production' }),
    ).toThrow('NODE_ENV must not be "production"');
  });

  it('lists every failed condition in one message', () => {
    expect(() =>
      assertStagingDatabase({
        host: 'db.example.com',
        port: '9471',
        dbName: 'other',
        nodeEnv: 'production',
        seedTarget: undefined,
      }),
    ).toThrow(/Refusing to seed staging/);
    let message = '';
    try {
      assertStagingDatabase({
        host: 'db.example.com',
        port: '9471',
        dbName: 'other',
        nodeEnv: 'production',
        seedTarget: undefined,
      });
    } catch (error) {
      message = (error as Error).message;
    }
    expect(message).not.toBe('');
    for (const name of ['SEED_TARGET', 'DB_HOST', 'DB_PORT', 'DB_NAME', 'NODE_ENV']) {
      expect(message).toContain(name);
    }
  });
});
