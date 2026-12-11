const LOCAL_HOSTS = ['127.0.0.1', 'localhost', '::1'];
const STAGING_PROXY_PORT = '9470';
const STAGING_DB_NAME = 'transcriptai';

export interface SeedEnv {
  host: string | undefined;
  port: string | undefined;
  dbName: string | undefined;
  nodeEnv: string | undefined;
  seedTarget: string | undefined;
}

// Sample rows may go to the staging database only. Staging is reached through the
// a database proxy (for example `fly proxy`) on STAGING_PROXY_PORT; production uses a different port,
// so a production connection cannot pass this check unless someone points the
// staging port at production. Every condition must hold.
export function assertStagingDatabase(env: SeedEnv): void {
  const problems: string[] = [];
  if (env.seedTarget !== 'staging') {
    problems.push('SEED_TARGET must be "staging"');
  }
  if (env.nodeEnv === 'production') {
    problems.push('NODE_ENV must not be "production"');
  }
  if (!LOCAL_HOSTS.includes(env.host ?? '')) {
    problems.push('DB_HOST must be 127.0.0.1 (the staging proxy)');
  }
  if (env.port !== STAGING_PROXY_PORT) {
    problems.push(`DB_PORT must be ${STAGING_PROXY_PORT} (the staging proxy)`);
  }
  if (env.dbName !== STAGING_DB_NAME) {
    problems.push(`DB_NAME must be ${STAGING_DB_NAME}`);
  }
  if (problems.length > 0) {
    throw new Error(
      `Refusing to seed staging: ${problems.join('; ')}. Sample data is only for the staging database.`,
    );
  }
}
