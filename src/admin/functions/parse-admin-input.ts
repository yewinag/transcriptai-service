// Checks what a super admin sent. Query strings and bodies are untrusted.
import { BadRequestException } from '@nestjs/common';

import { PLANS, type Plan } from '../../users/functions/plan-rules.js';

export type { Plan };

const MAX_PAGE_SIZE = 100;
const MAX_NOTE_LENGTH = 255;

const readString = (value: unknown): string | undefined =>
  typeof value === 'string' && value.trim() !== '' ? value.trim() : undefined;

/** Positive integer ids from the URL. Returned as strings: MySQL BIGINT ids are not safe as JS numbers. */
export function parseId(value: unknown, name = 'id'): string {
  if (typeof value !== 'string' || !/^[1-9][0-9]{0,18}$/.test(value)) {
    throw new BadRequestException(`${name} must be a positive whole number.`);
  }
  return value;
}

export function parsePlan(value: unknown): Plan {
  if (typeof value !== 'string' || !PLANS.includes(value as Plan)) {
    throw new BadRequestException('plan must be "free", "pro_monthly" or "pro_yearly".');
  }
  return value as Plan;
}

export function parsePlanChange(body: unknown): { plan: Plan; note: string | null } {
  const input = (body ?? {}) as Record<string, unknown>;
  const note = readString(input.note) ?? null;
  if (note !== null && note.length > MAX_NOTE_LENGTH) {
    throw new BadRequestException(`note must be ${MAX_NOTE_LENGTH} characters or fewer.`);
  }
  return { plan: parsePlan(input.plan), note };
}

export interface Paging {
  limit: number;
  offset: number;
}

export function parsePaging(query: Record<string, unknown>): Paging {
  const limit = query.limit === undefined ? 50 : Number(query.limit);
  const page = query.page === undefined ? 1 : Number(query.page);
  if (!Number.isInteger(limit) || limit < 1 || limit > MAX_PAGE_SIZE) {
    throw new BadRequestException(`limit must be between 1 and ${MAX_PAGE_SIZE}.`);
  }
  if (!Number.isInteger(page) || page < 1) {
    throw new BadRequestException('page must be 1 or more.');
  }
  return { limit, offset: (page - 1) * limit };
}

export type AccountType = 'all' | 'registered' | 'guest';

export function parseUserFilters(query: Record<string, unknown>) {
  const type = query.type ?? 'all';
  if (type !== 'all' && type !== 'registered' && type !== 'guest') {
    throw new BadRequestException('type must be "all", "registered" or "guest".');
  }
  return { type: type as AccountType, search: readString(query.search), ...parsePaging(query) };
}

export function parseAiUsageFilters(query: Record<string, unknown>) {
  const from = readString(query.from);
  const to = readString(query.to);
  const parseDate = (value: string | undefined, name: string) => {
    if (value === undefined) return undefined;
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) throw new BadRequestException(`${name} must be a date.`);
    return date;
  };
  return {
    userId: query.userId === undefined ? undefined : parseId(query.userId, 'userId'),
    from: parseDate(from, 'from'),
    to: parseDate(to, 'to'),
    ...parsePaging(query),
  };
}

export type SupportStatus = 'open' | 'ended';

export function parseSupportFilters(query: Record<string, unknown>) {
  const status = query.status === undefined ? undefined : query.status;
  if (status !== undefined && status !== 'open' && status !== 'ended') {
    throw new BadRequestException('status must be "open" or "ended".');
  }
  return { status: status as SupportStatus | undefined, ...parsePaging(query) };
}
