import { ForbiddenException, UnauthorizedException, type ExecutionContext } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { UsersRepository } from '../users/users.repository.js';
import { AdminGuard } from './admin.guard.js';

const contextWith = (userId?: string) =>
  ({ switchToHttp: () => ({ getRequest: () => ({ userId }) }) }) as unknown as ExecutionContext;

const usersWith = (role: 'user' | 'admin' | null) =>
  ({
    findById: vi.fn().mockResolvedValue(role === null ? null : { id: '1', role, plan: 'free' }),
  }) as unknown as UsersRepository;

describe('AdminGuard', () => {
  it('lets a super admin through', async () => {
    await expect(new AdminGuard(usersWith('admin')).canActivate(contextWith('1'))).resolves.toBe(true);
  });

  it('refuses a normal user with 403', async () => {
    await expect(new AdminGuard(usersWith('user')).canActivate(contextWith('1'))).rejects.toThrow(ForbiddenException);
  });

  it('refuses a token whose account is gone', async () => {
    await expect(new AdminGuard(usersWith(null)).canActivate(contextWith('1'))).rejects.toThrow(UnauthorizedException);
  });

  it('refuses a request with no logged-in user', async () => {
    await expect(new AdminGuard(usersWith('admin')).canActivate(contextWith(undefined))).rejects.toThrow(UnauthorizedException);
  });
});
