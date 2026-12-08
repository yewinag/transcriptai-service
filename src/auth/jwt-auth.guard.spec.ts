import type { ExecutionContext } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { jwtOptions } from './jwt.config.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';

const jwt = new JwtService(jwtOptions('s'.repeat(32)));
const guard = new JwtAuthGuard(jwt);

const requestWith = (authorization?: string) => {
  const request: { headers: object; userId?: string } = {
    headers: { authorization },
  };
  const context = {
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;
  return { request, context };
};

describe('JwtAuthGuard', () => {
  it('accepts a valid token and records the user', async () => {
    const { request, context } = requestWith(
      `Bearer ${await jwt.signAsync({ sub: '7' })}`,
    );

    expect(await guard.canActivate(context)).toBe(true);
    expect(request.userId).toBe('7');
  });

  it.each([
    ['no header', async () => undefined],
    ['no token', async () => 'Bearer '],
    ['another scheme', async () => 'Basic abc'],
    ['a malformed token', async () => 'Bearer abc'],
    [
      'an expired token',
      async () =>
        `Bearer ${await jwt.signAsync({ sub: '7' }, { expiresIn: -1 })}`,
    ],
    [
      'a token signed with another secret',
      async () =>
        `Bearer ${await new JwtService(jwtOptions('x'.repeat(32))).signAsync({ sub: '7' })}`,
    ],
  ])('refuses %s', async (_name, header) => {
    const { context } = requestWith(await header());

    await expect(guard.canActivate(context)).rejects.toThrow('log in');
  });

  it.each([undefined, 'short'])('refuses to start with secret %s', (secret) => {
    expect(() => jwtOptions(secret)).toThrow('JWT_SECRET');
  });
});
