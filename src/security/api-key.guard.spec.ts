import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import type { Reflector } from '@nestjs/core';
import { ApiKeyGuard } from './api-key.guard.js';

const KEY = 'k'.repeat(32);

const context = (headers: object) =>
  ({
    getHandler: () => null,
    getClass: () => null,
    switchToHttp: () => ({ getRequest: () => ({ headers }) }),
  }) as unknown as ExecutionContext;

const guard = (isPublic = false) =>
  new ApiKeyGuard(KEY, {
    getAllAndOverride: () => isPublic,
  } as unknown as Reflector);

describe('ApiKeyGuard', () => {
  it('allows the correct key', () => {
    expect(guard().canActivate(context({ 'x-api-key': KEY }))).toBe(true);
  });

  it.each([
    {},
    { 'x-api-key': '' },
    { 'x-api-key': `${KEY}x` },
    { 'x-api-key': [KEY, KEY] },
  ])('refuses %j', (headers) => {
    expect(() => guard().canActivate(context(headers))).toThrow(
      UnauthorizedException,
    );
  });

  it('needs no key on a public route', () => {
    expect(guard(true).canActivate(context({}))).toBe(true);
  });

  it.each([undefined, '', 'short'])('will not start with key %j', (key) => {
    expect(() => new ApiKeyGuard(key, {} as Reflector)).toThrow('API_KEY');
  });
});
