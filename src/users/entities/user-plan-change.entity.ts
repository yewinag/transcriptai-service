import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';
import {
  PRIMARY_ID,
  READ_ONLY,
  datetime,
  ubigint,
  varchar,
} from '../../database/columns.js';
import type { Plan } from '../functions/plan-rules.js';

// One plan change made by a super admin (migration 0011).
@Entity('user_plan_changes')
export class UserPlanChange {
  @PrimaryGeneratedColumn(PRIMARY_ID)
  id!: string;

  @Column(ubigint('user_id'))
  userId!: string;

  @Column(ubigint('changed_by_user_id', { nullable: true }))
  changedByUserId!: string | null;

  @Column(varchar('old_plan', 20))
  oldPlan!: Plan;

  @Column(varchar('new_plan', 20))
  newPlan!: Plan;

  @Column(varchar('note', 255, { nullable: true }))
  note!: string | null;

  @Column(datetime('created_at', READ_ONLY))
  createdAt!: Date;
}
