import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, QueryFailedError } from 'typeorm';
import { User } from './entities/user.entity.js';
import { endExpiredPro } from './functions/end-expired-pro.js';
import { isProActive, type Plan } from './functions/plan-rules.js';

/** What the API may show about a user. Never includes the password hash. */
export interface PublicUser {
  id: string;
  email: string;
  /** Null only for accounts made before names existed. */
  name: string | null;
  provider: 'email' | 'google';
  emailVerified: boolean;
  /** 'admin' is a super admin. */
  role: 'user' | 'admin';
  /** The plan in effect now: a Pro period that has ended shows as free. */
  plan: Plan;
  /** When the Pro period ends. Null unless the plan is Pro. */
  planExpiresAt: Date | null;
  lastLoginAt: Date | null;
  createdAt: Date;
}

const toPublic = (user: User): PublicUser => {
  const pro = isProActive(user.plan, user.planExpiresAt, new Date());
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    provider: user.provider,
    emailVerified: user.emailVerified,
    role: user.role,
    plan: pro ? user.plan : 'free',
    planExpiresAt: pro ? user.planExpiresAt : null,
    lastLoginAt: user.lastLoginAt,
    createdAt: user.createdAt,
  };
};

const isDuplicate = (error: unknown) =>
  error instanceof QueryFailedError &&
  (error.driverError as { code?: string }).code === 'ER_DUP_ENTRY';

@Injectable()
export class UsersRepository {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  async findById(id: string): Promise<PublicUser | null> {
    const user = await this.dataSource.getRepository(User).findOneBy({ id });
    return user ? toPublic(user) : null;
  }

  /** For checking a password: the only read that returns the hash. */
  async findForLogin(
    email: string,
  ): Promise<{ user: PublicUser; passwordHash: string | null } | null> {
    const user = await this.dataSource.getRepository(User).findOne({
      where: { email },
      select: {
        id: true,
        email: true,
        name: true,
        provider: true,
        emailVerified: true,
        role: true,
        plan: true,
        lastLoginAt: true,
        createdAt: true,
        passwordHash: true,
      },
    });
    return user
      ? { user: toPublic(user), passwordHash: user.passwordHash }
      : null;
  }

  /** Returns null if the email is already registered. */
  async create(
    email: string,
    passwordHash: string,
    name: string,
  ): Promise<PublicUser | null> {
    const repository = this.dataSource.getRepository(User);
    try {
      const { identifiers } = await repository.insert({
        email,
        passwordHash,
        name,
      });
      return await this.findById(String(identifiers[0].id));
    } catch (error) {
      if (isDuplicate(error)) return null;
      throw error;
    }
  }

  /** Create a Google OAuth user. Returns null if email is already registered (with any provider). */
  async createGoogle(
    email: string,
    name: string,
  ): Promise<PublicUser | null> {
    const repository = this.dataSource.getRepository(User);
    try {
      const { identifiers } = await repository.insert({
        email,
        name,
        provider: 'google',
        emailVerified: true,
      });
      return await this.findById(String(identifiers[0].id));
    } catch (error) {
      if (isDuplicate(error)) return null;
      throw error;
    }
  }

  /** Find user by email and provider. Used for Google OAuth to check if account exists with this provider. */
  async findByEmailAndProvider(
    email: string,
    provider: 'email' | 'google',
  ): Promise<PublicUser | null> {
    const user = await this.dataSource.getRepository(User).findOneBy({
      email,
      provider,
    });
    return user ? toPublic(user) : null;
  }

  /** Returns null if the account is gone. */
  async recordLogin(id: string): Promise<PublicUser | null> {
    await this.dataSource
      .getRepository(User)
      .update({ id }, { lastLoginAt: new Date() });
    return this.findById(id);
  }

  /**
   * The plan that applies now. An expired Pro period is ended first, so the
   * change is recorded. Returns null if the account is gone.
   */
  async currentPlan(id: string, now = new Date()): Promise<Plan | null> {
    return this.dataSource.transaction(async (manager) => {
      const user = await manager
        .getRepository(User)
        .createQueryBuilder('user')
        .setLock('pessimistic_write')
        .where('user.id = :id', { id })
        .getOne();
      if (!user) return null;
      await endExpiredPro(manager, user, now);
      return user.plan;
    });
  }

  /** Returns null if the account is gone. */
  async updateName(id: string, name: string): Promise<PublicUser | null> {
    await this.dataSource.getRepository(User).update({ id }, { name });
    return this.findById(id);
  }
}
