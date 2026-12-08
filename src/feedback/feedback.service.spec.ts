import { BadRequestException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { GuestSessionsRepository } from '../users/guest-sessions.repository.js';
import type { FeedbackRepository } from './feedback.repository.js';
import { FeedbackService } from './feedback.service.js';

const GUEST_TOKEN = 'a'.repeat(43);
const body = { page: 'contact', rating: 5, title: 'Great', description: 'Works well.' };

describe('FeedbackService', () => {
  const insert = vi.fn();
  const touch = vi.fn();
  let service: FeedbackService;

  beforeEach(() => {
    vi.resetAllMocks();
    insert.mockResolvedValue('42');
    touch.mockResolvedValue('7');
    service = new FeedbackService(
      { insert } as unknown as FeedbackRepository,
      { touch } as unknown as GuestSessionsRepository,
    );
  });

  it('stores feedback against the signed-in user, without a guest session', async () => {
    const receipt = await service.submit(body, '5', GUEST_TOKEN);

    expect(receipt).toEqual({ id: '42' });
    expect(touch).not.toHaveBeenCalled();
    expect(insert).toHaveBeenCalledWith(
      expect.objectContaining({ userId: '5', guestSessionId: null, rating: 5 }),
    );
  });

  it('stores feedback against the guest session when no user is signed in', async () => {
    await service.submit(body, undefined, GUEST_TOKEN);

    expect(touch).toHaveBeenCalledWith(GUEST_TOKEN);
    expect(insert).toHaveBeenCalledWith(
      expect.objectContaining({ userId: null, guestSessionId: '7' }),
    );
  });

  it('rejects a submission with neither a user nor a valid guest token', async () => {
    await expect(service.submit(body, undefined, 'short')).rejects.toThrow(
      new BadRequestException('A guest session is required.'),
    );
    await expect(service.submit(body)).rejects.toThrow(BadRequestException);
    expect(insert).not.toHaveBeenCalled();
    expect(touch).not.toHaveBeenCalled();
  });

  it('validates the body before touching any session or writing', async () => {
    await expect(service.submit({ ...body, rating: 9 }, '5')).rejects.toThrow(BadRequestException);
    expect(insert).not.toHaveBeenCalled();
  });
});
