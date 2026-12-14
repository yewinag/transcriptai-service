import type { EntityManager } from 'typeorm';
import type { User } from '../entities/user.entity.js';
import { endExpiredPro } from './end-expired-pro.js';

describe('endExpiredPro', () => {
  const now = new Date('2026-12-08T10:00:00Z');
  const update = vi.fn();
  const insert = vi.fn();
  const manager = {
    getRepository: (entity: { name: string }) =>
      entity.name === 'User' ? { update } : { insert },
  } as unknown as EntityManager;
  const userWith = (plan: 'free' | 'pro_monthly', planExpiresAt: Date | null) =>
    ({ id: '7', plan, planExpiresAt }) as User;

  beforeEach(() => {
    update.mockReset();
    insert.mockReset();
  });

  it('moves an ended Pro period back to Free and records it', async () => {
    const user = userWith('pro_monthly', new Date('2026-12-07T10:00:00Z'));

    expect(await endExpiredPro(manager, user, now)).toBe(true);
    expect(update).toHaveBeenCalledWith(
      { id: '7' },
      { plan: 'free', planExpiresAt: null },
    );
    expect(insert).toHaveBeenCalledWith({
      userId: '7',
      changedByUserId: null,
      oldPlan: 'pro_monthly',
      newPlan: 'free',
      note: 'Pro period ended',
    });
    expect(user.plan).toBe('free');
  });

  it('leaves an active Pro period alone', async () => {
    const user = userWith('pro_monthly', new Date('2026-12-20T10:00:00Z'));

    expect(await endExpiredPro(manager, user, now)).toBe(false);
    expect(update).not.toHaveBeenCalled();
    expect(insert).not.toHaveBeenCalled();
  });

  it('leaves a Free account alone', async () => {
    expect(await endExpiredPro(manager, userWith('free', null), now)).toBe(
      false,
    );
    expect(update).not.toHaveBeenCalled();
  });
});
