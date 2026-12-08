import { describe, expect, it } from 'vitest';
import {
  dayKeys,
  fillDailySeries,
  parseDays,
  utcDayKey,
} from './build-analytics.js';

describe('parseDays', () => {
  it('defaults to 30 and accepts 1 to 365', () => {
    expect(parseDays(undefined)).toBe(30);
    expect(parseDays('7')).toBe(7);
    expect(parseDays(365)).toBe(365);
  });

  it.each(['0', '366', 'abc', '1.5'])('refuses %s', (value) => {
    expect(() => parseDays(value)).toThrow();
  });
});

describe('dayKeys', () => {
  it('lists the last N UTC days, oldest first, ending today', () => {
    const now = new Date('2026-12-08T23:30:00Z');
    expect(dayKeys(3, now)).toEqual(['2026-12-06', '2026-12-07', '2026-12-08']);
  });

  it('uses the UTC date, not the local one', () => {
    expect(utcDayKey(new Date('2026-01-01T00:30:00+07:00'))).toBe('2025-12-31');
  });
});

describe('fillDailySeries', () => {
  it('fills days with no activity with zeros', () => {
    const counts = {
      newUsers: new Map([['2026-12-07', 2]]),
      aiCalls: new Map([['2026-12-07', 5]]),
      aiTokens: new Map([['2026-12-07', 900]]),
      supportChats: new Map<string, number>(),
    };
    expect(fillDailySeries(['2026-12-06', '2026-12-07'], counts)).toEqual([
      { date: '2026-12-06', newUsers: 0, aiCalls: 0, aiTokens: 0, supportChats: 0 },
      { date: '2026-12-07', newUsers: 2, aiCalls: 5, aiTokens: 900, supportChats: 0 },
    ]);
  });
});
