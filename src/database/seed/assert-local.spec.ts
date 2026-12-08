import { assertLocalDatabase } from './assert-local.js';

describe('assertLocalDatabase', () => {
  it('allows a local development database', () => {
    expect(() => assertLocalDatabase('127.0.0.1', undefined)).not.toThrow();
  });

  it.each([
    ['db.example.com', 'development'],
    [undefined, 'development'],
    ['127.0.0.1', 'production'],
  ])('refuses host %s with NODE_ENV %s', (host, nodeEnv) => {
    expect(() => assertLocalDatabase(host, nodeEnv)).toThrow('Refusing');
  });
});
