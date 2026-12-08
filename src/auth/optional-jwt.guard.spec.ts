import type { ExecutionContext } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { jwtOptions } from './jwt.config.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';
import { OptionalJwtGuard } from './optional-jwt.guard.js';

const jwt = new JwtService(jwtOptions('s'.repeat(32)));
const guard = new OptionalJwtGuard(new JwtAuthGuard(jwt));

describe('OptionalJwtGuard', () => {
  const run = async (authorization?: string) => {
    const request: { headers: object; userId?: string } = {
      headers: { authorization },
    };
    const context = {
      switchToHttp: () => ({ getRequest: () => request }),
    } as unknown as ExecutionContext;
    return { allowed: await guard.canActivate(context), request };
  };

  it('records a logged-in user', async () => {
    const token = await jwt.signAsync({ sub: '7' });

    expect((await run(`Bearer ${token}`)).request.userId).toBe('7');
  });

  it.each([undefined, 'Bearer forged'])(
    'treats %s as a guest',
    async (auth) => {
      const { allowed, request } = await run(auth);

      expect(allowed).toBe(true);
      expect(request.userId).toBeUndefined();
    },
  );
});
