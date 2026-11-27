import { describe, expect, it } from 'vitest';

import { backfillDays, joinRefusal, retentionCutoff, toCsv } from '@/lib/teams/admin';

describe('joinRefusal', () => {
  it('lets anyone from the domain join an open team', () => {
    expect(joinRefusal(null, { invite_only: false })).toBeNull();
    expect(joinRefusal(null, null)).toBeNull();
  });
  it('admits only invited people to an invite-only team', () => {
    expect(joinRefusal(null, { invite_only: true })).toMatch(/invited/);
    expect(joinRefusal({ status: 'invited' }, { invite_only: true })).toBeNull();
    expect(joinRefusal({ status: 'active' }, { invite_only: true })).toBeNull();
  });
  it('never readmits someone an admin removed', () => {
    expect(joinRefusal({ status: 'removed' }, null)).toMatch(/removed/);
  });
});

describe('retention', () => {
  const now = new Date('2026-11-27T00:00:00Z');
  it('has no cutoff when the org keeps data', () => {
    expect(retentionCutoff({ retention_days: 0 }, now)).toBeNull();
    expect(retentionCutoff(null, now)).toBeNull();
  });
  it('cuts off N days back', () => {
    expect(retentionCutoff({ retention_days: 90 }, now)?.toISOString()).toBe('2026-08-29T00:00:00.000Z');
  });
  it('never backfills past the retention window', () => {
    expect(backfillDays({ backfill_days: 30, retention_days: 7 })).toBe(7);
    expect(backfillDays({ backfill_days: 30, retention_days: 0 })).toBe(30);
    expect(backfillDays(null)).toBe(30);
  });
});

describe('toCsv', () => {
  it('quotes commas, quotes and newlines', () => {
    expect(toCsv([['a', 'b,c', 'say "hi"', 'x\ny', null, 3]])).toBe('a,"b,c","say ""hi""","x\ny",,3\r\n');
  });
  it('defuses spreadsheet formulas', () => {
    expect(toCsv([['=HYPERLINK("x")', '+1', '-2', '@SUM(A1)']])).toBe(`"'=HYPERLINK(""x"")",'+1,'-2,'@SUM(A1)\r\n`);
  });
});

describe('logSafe', () => {
  it('keeps the message and drops fields that can quote a row', async () => {
    const { logSafe } = await import('@/lib/api');
    const pg = { message: 'new row violates check constraint', details: 'Failing row contains (I will send the deck)' };
    expect(logSafe(pg)).toBe('new row violates check constraint');
    expect(logSafe(new Error('boom'))).toContain('boom');
    expect(logSafe(42)).toBe('non-Error thrown');
  });
});
