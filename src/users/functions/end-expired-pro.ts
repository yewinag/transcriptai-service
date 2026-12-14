import type { EntityManager } from 'typeorm';
import { UserPlanChange } from '../entities/user-plan-change.entity.js';
import { User } from '../entities/user.entity.js';
import { isProActive } from './plan-rules.js';

/**
 * Moves an account whose Pro period has ended back to Free, and records the
 * change in the plan history. Call inside a transaction, with the user row
 * locked. Returns true when it changed the plan.
 */
export async function endExpiredPro(
  manager: EntityManager,
  user: User,
  now: Date,
): Promise<boolean> {
  if (user.plan === 'free' || isProActive(user.plan, user.planExpiresAt, now)) {
    return false;
  }
  const oldPlan = user.plan;
  await manager
    .getRepository(User)
    .update({ id: user.id }, { plan: 'free', planExpiresAt: null });
  await manager.getRepository(UserPlanChange).insert({
    userId: user.id,
    changedByUserId: null,
    oldPlan,
    newPlan: 'free',
    note: 'Pro period ended',
  });
  user.plan = 'free';
  user.planExpiresAt = null;
  return true;
}
