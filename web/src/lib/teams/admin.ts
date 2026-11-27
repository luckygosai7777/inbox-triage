/**
 * Pure rules behind the admin controls (Phase 2). The routes and the sync
 * cron do the I/O; these decide.
 */

export type OrgSettings = {
  reply_hours: number;
  business_hours: [number, number];
  timezone: string;
  backfill_days: number;
  /** Stop reading mail for the whole org. Rows already stored stay readable. */
  paused?: boolean;
  /** Only addresses an admin invited may join on sign-in. */
  invite_only?: boolean;
  /** Delete rows and thread metadata older than this many days; 0 or unset keeps them. */
  retention_days?: number;
};

/** Why this sign-in may not join the org, or null if it may. */
export function joinRefusal(existing: { status: string } | null, settings: Partial<OrgSettings> | null): string | null {
  if (existing?.status === 'removed') return 'Your access to this team was removed by an admin.';
  if (!existing && settings?.invite_only) return 'This team only admits people an admin has invited. Ask your admin to invite you.';
  return null;
}

/** Everything older than this goes, or null when the org keeps data. */
export function retentionCutoff(settings: Partial<OrgSettings> | null, now = new Date()): Date | null {
  const days = Number(settings?.retention_days ?? 0);
  return days > 0 ? new Date(now.getTime() - days * 86_400_000) : null;
}

/**
 * How far back a backfill may read. Never past the retention window, or a
 * fresh backfill would re-create rows retention just deleted.
 */
export function backfillDays(settings: Partial<OrgSettings> | null): number {
  const backfill = Number(settings?.backfill_days ?? 30);
  const keep = Number(settings?.retention_days ?? 0);
  return keep > 0 ? Math.min(backfill, keep) : backfill;
}

/**
 * RFC 4180 CSV. Cells that a spreadsheet would run as a formula are prefixed
 * with an apostrophe: audit targets include addresses and names we didn't write.
 */
export function toCsv(rows: (string | number | null)[][]): string {
  const cell = (value: string | number | null) => {
    let text = value === null ? '' : String(value);
    if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
    return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  return rows.map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n';
}
