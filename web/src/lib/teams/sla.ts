/**
 * The zero-setup response metric: a client's ask that no connected teammate
 * has answered within the org's reply time (default 24 business hours).
 *
 * Nobody configures rules: business hours, timezone and the threshold are org
 * settings with defaults, and "answered" means any teammate replied in the
 * thread (lib/teams/sync.ts closes those rows), not only the person asked.
 */

export type ReplySettings = { reply_hours: number; business_hours: [number, number]; timezone: string };

export const DEFAULT_REPLY: ReplySettings = { reply_hours: 24, business_hours: [9, 18], timezone: 'Asia/Kolkata' };

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

/** Minutes the zone is ahead of UTC at this instant (IST: +330). */
export function zoneOffsetMinutes(at: Date, timezone: string): number {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      hourCycle: 'h23',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
    })
      .formatToParts(at)
      .map((p) => [p.type, p.value]),
  );
  const wall = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute, +parts.second);
  return Math.round((wall - Math.floor(at.getTime() / 1000) * 1000) / 60_000);
}

/**
 * Business hours (Mon–Fri, `business_hours` local) between two instants.
 * shortcut: each end uses its own UTC offset, so a DST change inside the window
 * can be off by its one hour; irrelevant for IST, fine for a reply alert.
 */
export function businessHoursBetween(start: Date, end: Date, settings: Pick<ReplySettings, 'business_hours' | 'timezone'>): number {
  if (end <= start) return 0;
  const [open, close] = settings.business_hours;
  // Local wall-clock time, expressed as if it were UTC, so days and hours are plain arithmetic.
  const a = start.getTime() + zoneOffsetMinutes(start, settings.timezone) * 60_000;
  const b = end.getTime() + zoneOffsetMinutes(end, settings.timezone) * 60_000;
  let total = 0;
  for (let day = Math.floor(a / DAY); day <= Math.floor(b / DAY); day++) {
    const weekday = new Date(day * DAY).getUTCDay();
    if (weekday === 0 || weekday === 6) continue;
    const from = Math.max(a, day * DAY + open * HOUR);
    const to = Math.min(b, day * DAY + close * HOUR);
    if (to > from) total += to - from;
  }
  return total / HOUR;
}

/** Waiting business hours for an open unanswered ask, or null when the clock doesn't apply. */
export function replyWait(
  row: { direction: string; status: string; source_sent_at?: string | null },
  settings: ReplySettings,
  now = new Date(),
): { hours: number; overdue: boolean } | null {
  if (row.direction !== 'unanswered_ask' || row.status !== 'open' || !row.source_sent_at) return null;
  const hours = Math.floor(businessHoursBetween(new Date(row.source_sent_at), now, settings));
  return { hours, overdue: hours >= settings.reply_hours };
}

/** The org's settings with defaults filled in, so an older org row never breaks the clock. */
export function replySettings(settings: Partial<ReplySettings> | null | undefined): ReplySettings {
  return { ...DEFAULT_REPLY, ...(settings ?? {}) } as ReplySettings;
}
