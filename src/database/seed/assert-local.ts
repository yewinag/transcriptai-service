const LOCAL_HOSTS = ['127.0.0.1', 'localhost', '::1'];

// Mock rows must never reach a shared or production database.
export function assertLocalDatabase(
  host: string | undefined,
  nodeEnv: string | undefined,
): void {
  if (nodeEnv === 'production' || !LOCAL_HOSTS.includes(host ?? '')) {
    throw new Error(
      'Refusing to seed: mock data is only for a local development database.',
    );
  }
}
