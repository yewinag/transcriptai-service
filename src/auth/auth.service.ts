import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { parseName } from '../users/functions/display-name.js';
import { randomNinjaName } from '../users/functions/ninja-name.js';
import { type PublicUser, UsersRepository } from '../users/users.repository.js';
import { parseLogin, parseRegistration } from './functions/credentials.js';
import { LoginThrottle } from './functions/login-throttle.js';
import { hashPassword, verifyPassword } from './functions/password.js';
import {
  hashRefreshToken,
  newRefreshToken,
  readRefreshToken,
  REFRESH_LIFETIME_MS,
} from './functions/refresh-token.js';
import { RefreshTokensRepository } from './refresh-tokens.repository.js';

export interface Session {
  user: PublicUser;
  /** Sent with each request. Lasts 1 day. */
  token: string;
  /** Gets a new `token` when it expires. Lasts 30 days. */
  refreshToken: string;
}

const WRONG_LOGIN = 'Wrong email or password.';

@Injectable()
export class AuthService {
  private readonly throttle = new LoginThrottle();
  // Checked when there is no account, so both cases take the same time.
  private readonly decoy = hashPassword('no account has this password');

  constructor(
    private readonly users: UsersRepository,
    private readonly jwt: JwtService,
    private readonly refreshTokens: RefreshTokensRepository,
  ) {}

  async register(body: unknown): Promise<Session> {
    const { email, password } = parseRegistration(body);
    const user = await this.users.create(
      email,
      await hashPassword(password),
      randomNinjaName(),
    );
    if (!user) {
      throw new ConflictException('This email is already registered.');
    }
    return this.startSession(user);
  }

  async login(body: unknown): Promise<Session> {
    const { email, password } = parseLogin(body);
    this.throttle.attempt(email);

    const found = await this.users.findForLogin(email);
    const matches = await verifyPassword(
      password,
      found?.passwordHash ?? (await this.decoy),
    );
    if (!found?.passwordHash || !matches) {
      throw new UnauthorizedException(WRONG_LOGIN);
    }

    this.throttle.clear(email);
    return this.startSession(found.user);
  }

  /** A new access token. The refresh token stays the same until it expires. */
  async refresh(body: unknown): Promise<{ token: string }> {
    const token = readRefreshToken(body);
    const userId = token
      ? await this.refreshTokens.findUserId(hashRefreshToken(token))
      : null;
    if (!userId) throw new UnauthorizedException('Please log in again.');
    return { token: await this.signAccessToken(userId) };
  }

  /** Succeeds even for an unknown token: the caller is logged out either way. */
  async logout(body: unknown): Promise<void> {
    const token = readRefreshToken(body);
    if (token) await this.refreshTokens.delete(hashRefreshToken(token));
  }

  async getUser(id: string): Promise<PublicUser> {
    const user = await this.users.findById(id);
    // The token is valid but the account is gone.
    if (!user) throw new UnauthorizedException('Please log in again.');
    return user;
  }

  async updateName(id: string, body: unknown): Promise<PublicUser> {
    const user = await this.users.updateName(id, parseName(body));
    if (!user) throw new UnauthorizedException('Please log in again.');
    return user;
  }

  private async startSession({ id }: PublicUser): Promise<Session> {
    const user = await this.users.recordLogin(id);
    if (!user) throw new UnauthorizedException('Please log in again.');

    const refreshToken = newRefreshToken();
    await this.refreshTokens.create(
      user.id,
      hashRefreshToken(refreshToken),
      new Date(Date.now() + REFRESH_LIFETIME_MS),
    );
    return { user, token: await this.signAccessToken(user.id), refreshToken };
  }

  private signAccessToken(userId: string): Promise<string> {
    return this.jwt.signAsync({ sub: userId });
  }
}
