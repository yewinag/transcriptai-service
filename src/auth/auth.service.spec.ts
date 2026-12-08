import { JwtService } from '@nestjs/jwt';
import type { UsersRepository } from '../users/users.repository.js';
import { AuthService } from './auth.service.js';
import { hashPassword } from './functions/password.js';
import { jwtOptions } from './jwt.config.js';
import { hashRefreshToken } from './functions/refresh-token.js';
import type { RefreshTokensRepository } from './refresh-tokens.repository.js';

const user = {
  id: '7',
  email: 'a@b.co',
  name: 'Silent Fox',
  createdAt: new Date(0),
};
const registration = {
  email: 'A@B.co',
  password: 'long enough',
  confirmPassword: 'long enough',
};

describe('AuthService', () => {
  const users = {
    findById: vi.fn(),
    findForLogin: vi.fn(),
    create: vi.fn(),
    updateName: vi.fn(),
    recordLogin: vi.fn(),
  };
  const tokens = { create: vi.fn(), findUserId: vi.fn(), delete: vi.fn() };
  const jwt = new JwtService(jwtOptions('s'.repeat(32)));
  let service: AuthService;

  beforeEach(() => {
    vi.resetAllMocks();
    users.recordLogin.mockResolvedValue(user);
    service = new AuthService(
      users as unknown as UsersRepository,
      jwt,
      tokens as unknown as RefreshTokensRepository,
    );
  });

  it('stores a hash, never the password, and returns a token', async () => {
    users.create.mockResolvedValue(user);

    const session = await service.register(registration);

    const [email, stored, name] = users.create.mock.calls[0];
    expect(name).toMatch(/^[a-z]+-[a-z]+$/); // a random ninja name slug
    expect(email).toBe('a@b.co');
    expect(stored).toMatch(/^scrypt\$/);
    expect(users.recordLogin).toHaveBeenCalledWith('7');
    expect(session.user).toEqual(user);
    expect(await jwt.verifyAsync(session.token)).toMatchObject({ sub: '7' });
  });

  it('refuses an email that is already registered', async () => {
    users.create.mockResolvedValue(null);

    await expect(service.register(registration)).rejects.toThrow(
      'already registered',
    );
  });

  it('logs in with the right password', async () => {
    const passwordHash = await hashPassword('long enough');
    users.findForLogin.mockResolvedValue({ user, passwordHash });

    const session = await service.login(registration);

    expect(users.findForLogin).toHaveBeenCalledWith('a@b.co');
    expect(session.user).toEqual(user);
  });

  it.each([
    ['an unknown email', async () => null],
    [
      'an account without a password',
      async () => ({ user, passwordHash: null }),
    ],
    [
      'a wrong password',
      async () => ({ user, passwordHash: await hashPassword('another one') }),
    ],
  ])('gives the same answer for %s', async (_name, found) => {
    users.findForLogin.mockResolvedValue(await found());

    await expect(service.login(registration)).rejects.toThrow(
      'Wrong email or password.',
    );
  });

  it('stops checking passwords after repeated failures', async () => {
    users.findForLogin.mockResolvedValue(null);
    for (let i = 0; i < 5; i++) {
      await expect(service.login(registration)).rejects.toThrow('Wrong email');
    }

    await expect(service.login(registration)).rejects.toThrow('Too many');
    expect(users.findForLogin).toHaveBeenCalledTimes(5);
  });

  it('saves a new name, trimmed', async () => {
    users.updateName.mockResolvedValue(user);

    await service.updateName('7', { name: '  Jade Crane ' });

    expect(users.updateName).toHaveBeenCalledWith('7', 'Jade Crane');
  });

  it('gives a 1 day token and stores only the hash of the refresh token', async () => {
    users.create.mockResolvedValue(user);

    const { token, refreshToken } = await service.register(registration);

    const { iat, exp } = await jwt.verifyAsync(token);
    expect(exp - iat).toBe(24 * 60 * 60);
    const [userId, stored, expiresAt] = tokens.create.mock.calls[0];
    expect([userId, stored]).toEqual(['7', hashRefreshToken(refreshToken)]);
    expect(expiresAt.getTime() - Date.now()).toBeGreaterThan(29 * 86_400_000);
  });

  it('exchanges a known refresh token for a new access token', async () => {
    tokens.findUserId.mockResolvedValue('7');

    const { token } = await service.refresh({ refreshToken: 'abc' });

    expect(tokens.findUserId).toHaveBeenCalledWith(hashRefreshToken('abc'));
    expect(await jwt.verifyAsync(token)).toMatchObject({ sub: '7' });
  });

  it.each([{}, { refreshToken: 'unknown' }])(
    'refuses to refresh with %j',
    async (body) => {
      tokens.findUserId.mockResolvedValue(null);

      await expect(service.refresh(body)).rejects.toThrow('log in again');
    },
  );

  it('forgets the refresh token on logout', async () => {
    await service.logout({ refreshToken: 'abc' });
    await service.logout({});

    expect(tokens.delete.mock.calls).toEqual([[hashRefreshToken('abc')]]);
  });

  it('asks a deleted user to log in again', async () => {
    users.findById.mockResolvedValue(null);

    await expect(service.getUser('7')).rejects.toThrow('log in again');
  });
});
