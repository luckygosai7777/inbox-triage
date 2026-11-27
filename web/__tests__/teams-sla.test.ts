import { describe, expect, it } from 'vitest';

import { businessHoursBetween, replySettings, replyWait, zoneOffsetMinutes } from '@/lib/teams/sla';

const IST = { business_hours: [9, 18] as [number, number], timezone: 'Asia/Kolkata' };
// Helper: an IST wall-clock time as an instant.
const ist = (iso: string) => new Date(`${iso}+05:30`);

describe('zoneOffsetMinutes', () => {
  it('knows IST and UTC', () => {
    expect(zoneOffsetMinutes(new Date('2026-11-27T00:00:00Z'), 'Asia/Kolkata')).toBe(330);
    expect(zoneOffsetMinutes(new Date('2026-11-27T00:00:00Z'), 'UTC')).toBe(0);
  });
  it('follows daylight saving', () => {
    expect(zoneOffsetMinutes(new Date('2026-07-01T12:00:00Z'), 'Europe/London')).toBe(60);
    expect(zoneOffsetMinutes(new Date('2026-12-01T12:00:00Z'), 'Europe/London')).toBe(0);
  });
});

describe('businessHoursBetween', () => {
  it('counts only the open part of a working day', () => {
    // Fri 27 Nov 2026, 07:00 → 20:00 IST: 09:00–18:00 counts.
    expect(businessHoursBetween(ist('2026-11-27T07:00:00'), ist('2026-11-27T20:00:00'), IST)).toBe(9);
  });
  it('skips the weekend', () => {
    // Fri 17:00 → Mon 10:00 = 1h Friday + 1h Monday.
    expect(businessHoursBetween(ist('2026-11-27T17:00:00'), ist('2026-11-30T10:00:00'), IST)).toBe(2);
  });
  it('is zero for a reversed or weekend-only window', () => {
    expect(businessHoursBetween(ist('2026-11-28T10:00:00'), ist('2026-11-29T16:00:00'), IST)).toBe(0);
    expect(businessHoursBetween(ist('2026-11-30T10:00:00'), ist('2026-11-27T10:00:00'), IST)).toBe(0);
  });
  it('treats evening mail as arriving at next opening', () => {
    // Mon 22:00 → Wed 18:00 = Tue 9h + Wed 9h.
    expect(businessHoursBetween(ist('2026-11-30T22:00:00'), ist('2026-12-02T18:00:00'), IST)).toBe(18);
  });
});

describe('replyWait', () => {
  const settings = replySettings({ reply_hours: 24 });
  const ask = { direction: 'unanswered_ask', status: 'open', source_sent_at: ist('2026-11-23T09:00:00').toISOString() };

  it('flags an ask past the reply time', () => {
    // Mon 09:00 → Thu 12:00 = 9 + 9 + 9 + 3 = 30 business hours.
    expect(replyWait(ask, settings, ist('2026-11-26T12:00:00'))).toEqual({ hours: 30, overdue: true });
  });
  it('does not flag one still inside it', () => {
    expect(replyWait(ask, settings, ist('2026-11-24T12:00:00'))).toEqual({ hours: 12, overdue: false });
  });
  it('applies only to open unanswered asks with a known send time', () => {
    expect(replyWait({ ...ask, direction: 'we_owe' }, settings)).toBeNull();
    expect(replyWait({ ...ask, status: 'done' }, settings)).toBeNull();
    expect(replyWait({ ...ask, source_sent_at: null }, settings)).toBeNull();
  });
  it('fills defaults for an org with older settings', () => {
    expect(replySettings(null)).toEqual({ reply_hours: 24, business_hours: [9, 18], timezone: 'Asia/Kolkata' });
  });
});
