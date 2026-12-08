import { databaseOptions } from './database.config.js';

const env: Record<string, string> = {
  DB_HOST: '127.0.0.1',
  DB_USER: 'app',
  DB_PASSWORD: 'secret',
  DB_NAME: 'transcriptai',
};
const read = (values: Record<string, string>) => (key: string) => values[key];

describe('databaseOptions', () => {
  it('builds MySQL options that never change the schema', () => {
    expect(databaseOptions(read(env))).toMatchObject({
      type: 'mysql',
      port: 3306,
      database: 'transcriptai',
      charset: 'utf8mb4_unicode_ci',
      timezone: 'Z',
      synchronize: false,
    });
  });

  it.each(['DB_HOST', 'DB_USER', 'DB_PASSWORD', 'DB_NAME'])(
    'rejects a missing %s',
    (key) => {
      expect(() => databaseOptions(read({ ...env, [key]: '' }))).toThrow(key);
    },
  );

  it.each(['abc', '0', '70000'])('rejects DB_PORT=%s', (port) => {
    expect(() => databaseOptions(read({ ...env, DB_PORT: port }))).toThrow(
      'DB_PORT',
    );
  });
});
