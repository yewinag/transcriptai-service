import { BadRequestException, NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { AdminRepository } from './admin.repository.js';
import { AdminService } from './admin.service.js';

const user = { id: '5', email: 'a@example.com', name: null, role: 'user' as const, plan: 'pro_monthly' as const, createdAt: new Date(), lastLoginAt: null };

function setup(changePlan: ReturnType<typeof vi.fn>) {
  const repository = { changePlan } as unknown as AdminRepository;
  return new AdminService(repository);
}

describe('AdminService.changePlan', () => {
  it('passes the admin, user, plan and note to the repository', async () => {
    const changePlan = vi.fn().mockResolvedValue({ status: 'changed', user });
    const service = setup(changePlan);

    await expect(service.changePlan('1', '5', { plan: 'pro_monthly', note: 'Trial' })).resolves.toEqual(user);
    expect(changePlan).toHaveBeenCalledWith('1', '5', 'pro_monthly', 'Trial');
  });

  it('returns 404 when the user does not exist', async () => {
    const service = setup(vi.fn().mockResolvedValue({ status: 'not_found' }));
    await expect(service.changePlan('1', '5', { plan: 'pro_monthly' })).rejects.toThrow(NotFoundException);
  });

  it('returns 400 when the user is already on that plan', async () => {
    const service = setup(vi.fn().mockResolvedValue({ status: 'unchanged' }));
    await expect(service.changePlan('1', '5', { plan: 'pro_monthly' })).rejects.toThrow(BadRequestException);
  });

  it('refuses a bad user id before touching the database', async () => {
    const changePlan = vi.fn();
    await expect(setup(changePlan).changePlan('1', 'abc', { plan: 'pro_monthly' })).rejects.toThrow(BadRequestException);
    expect(changePlan).not.toHaveBeenCalled();
  });
});

describe('AdminService.getSupportConversation', () => {
  it('returns 404 when the conversation does not exist', async () => {
    const repository = { findSupportConversation: vi.fn().mockResolvedValue(null) } as unknown as AdminRepository;
    await expect(new AdminService(repository).getSupportConversation('9')).rejects.toThrow(NotFoundException);
  });

  it('refuses a bad id before querying', async () => {
    const find = vi.fn();
    const repository = { findSupportConversation: find } as unknown as AdminRepository;
    await expect(new AdminService(repository).getSupportConversation('x')).rejects.toThrow(BadRequestException);
    expect(find).not.toHaveBeenCalled();
  });
});

describe('AdminService detail views', () => {
  it('returns 404 for an unknown user', async () => {
    const repository = { findUserDetail: vi.fn().mockResolvedValue(null) } as unknown as AdminRepository;
    await expect(new AdminService(repository).getUser('9')).rejects.toThrow(NotFoundException);
  });

  it('returns 404 for an unknown AI call and refuses a bad id before querying', async () => {
    const find = vi.fn().mockResolvedValue(null);
    const service = new AdminService({ findAiUsage: find } as unknown as AdminRepository);
    await expect(service.getAiUsage('9')).rejects.toThrow(NotFoundException);
    await expect(service.getAiUsage('x')).rejects.toThrow(BadRequestException);
    expect(find).toHaveBeenCalledTimes(1);
  });
});

describe('AdminService.listRecentPosts', () => {
  it('passes the paging from the query to the repository', async () => {
    const listRecentPosts = vi.fn().mockResolvedValue({ items: [], total: 0 });
    const repository = { listRecentPosts } as unknown as AdminRepository;
    await new AdminService(repository).listRecentPosts({ limit: '20', page: '3' });
    expect(listRecentPosts).toHaveBeenCalledWith({ limit: 20, offset: 40 });
  });

  it('refuses a bad limit before querying', async () => {
    const listRecentPosts = vi.fn();
    const repository = { listRecentPosts } as unknown as AdminRepository;
    await expect(new AdminService(repository).listRecentPosts({ limit: '500' })).rejects.toThrow(BadRequestException);
    expect(listRecentPosts).not.toHaveBeenCalled();
  });
});

describe('AdminService.listReviews', () => {
  it('passes the paging from the query to the repository', async () => {
    const listReviews = vi.fn().mockResolvedValue({ items: [], total: 0 });
    const repository = { listReviews } as unknown as AdminRepository;
    await new AdminService(repository).listReviews({ limit: '10', page: '2' });
    expect(listReviews).toHaveBeenCalledWith({ limit: 10, offset: 10 });
  });

  it('refuses a bad page before querying', async () => {
    const listReviews = vi.fn();
    const repository = { listReviews } as unknown as AdminRepository;
    await expect(new AdminService(repository).listReviews({ page: '0' })).rejects.toThrow(BadRequestException);
    expect(listReviews).not.toHaveBeenCalled();
  });
});
