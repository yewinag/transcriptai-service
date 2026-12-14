import { BadRequestException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import {
  parseAiUsageFilters,
  parseId,
  parsePlanChange,
  parsePaging,
  parseSupportFilters,
  parseUserFilters,
} from './parse-admin-input.js';

describe('parseId', () => {
  it('accepts positive whole numbers as strings', () => {
    expect(parseId('42')).toBe('42');
  });

  it.each(['0', '-1', '1.5', 'abc', '', '99999999999999999999'])('refuses %s', (value) => {
    expect(() => parseId(value)).toThrow(BadRequestException);
  });
});

describe('parsePlanChange', () => {
  it('accepts free, pro_monthly or pro_yearly with an optional note', () => {
    expect(parsePlanChange({ plan: 'pro_monthly', note: ' Trial ' })).toEqual({ plan: 'pro_monthly', note: 'Trial' });
    expect(parsePlanChange({ plan: 'pro_yearly' })).toEqual({ plan: 'pro_yearly', note: null });
    expect(parsePlanChange({ plan: 'free' })).toEqual({ plan: 'free', note: null });
  });

  it('refuses other plans, including the old single pro value, and long notes', () => {
    expect(() => parsePlanChange({ plan: 'premium' })).toThrow(BadRequestException);
    expect(() => parsePlanChange({ plan: 'pro' })).toThrow(BadRequestException);
    expect(() => parsePlanChange({})).toThrow(BadRequestException);
    expect(() => parsePlanChange({ plan: 'pro_monthly', note: 'x'.repeat(256) })).toThrow(BadRequestException);
  });
});

describe('parsePaging', () => {
  it('defaults to page 1 with 50 rows', () => {
    expect(parsePaging({})).toEqual({ limit: 50, offset: 0 });
  });

  it('computes the offset from the page', () => {
    expect(parsePaging({ page: '3', limit: '20' })).toEqual({ limit: 20, offset: 40 });
  });

  it('refuses a page size over 100', () => {
    expect(() => parsePaging({ limit: '101' })).toThrow(BadRequestException);
  });
});

describe('parseAiUsageFilters', () => {
  it('refuses a date that does not parse', () => {
    expect(() => parseAiUsageFilters({ from: 'not-a-date' })).toThrow(BadRequestException);
  });

  it('parses the date range and user id', () => {
    const filters = parseAiUsageFilters({ from: '2026-12-01', to: '2026-12-31', userId: '7' });
    expect(filters.userId).toBe('7');
    expect(filters.from).toBeInstanceOf(Date);
    expect(filters.to).toBeInstanceOf(Date);
  });
});

describe('parseSupportFilters', () => {
  it('accepts open or ended, or no filter', () => {
    expect(parseSupportFilters({ status: 'open' }).status).toBe('open');
    expect(parseSupportFilters({ status: 'ended' }).status).toBe('ended');
    expect(parseSupportFilters({}).status).toBeUndefined();
  });

  it('refuses any other status', () => {
    expect(() => parseSupportFilters({ status: 'all' })).toThrow(BadRequestException);
  });
});

describe('parseUserFilters', () => {
  it('defaults to all accounts, and accepts registered or guest', () => {
    expect(parseUserFilters({}).type).toBe('all');
    expect(parseUserFilters({ type: 'registered' }).type).toBe('registered');
    expect(parseUserFilters({ type: 'guest' }).type).toBe('guest');
  });

  it('refuses another type', () => {
    expect(() => parseUserFilters({ type: 'admins' })).toThrow(BadRequestException);
  });
});
