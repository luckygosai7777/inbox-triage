/**
 * GET   /api/teams/admin — members, mailboxes and the recent audit log (admin).
 * PATCH /api/teams/admin — org name, extra domains and settings (admin).
 * DELETE /api/teams/admin?confirm=<primary domain> — delete ALL org data (admin):
 *        revoke every mailbox's Google access, then delete the org, which
 *        cascades to every Teams table.
 *
 * Reads and writes go through the admin's own session, so RLS and the column
 * grants in 003_teams.sql enforce this, not just the role check here.
 */
import { isDemo } from '@/lib/demo';
import { demoAdmin } from '@/lib/teams/demo';
import { z } from 'zod';

import { HttpError, route } from '@/lib/api';
import { adminClient } from '@/lib/supabase';
import { audit, memberFor, requireRole } from '@/lib/teams/context';
import { teamAuth } from '@/lib/teams/sync';

export const GET = route(async ({ user, db }) => {
    if (isDemo()) return demoAdmin();
  const me = await memberFor(user.id);
  requireRole(me, 'admin');
  const [{ data: members }, { data: mailboxes }, { data: events }] = await Promise.all([
    (db as any).from('members').select('id, email, name, role, status, created_at').eq('org_id', me.org_id).order('created_at'),
    (db as any)
      .from('mailboxes')
      .select('id, member_id, email, sync_status, sync_error, last_synced_at, visible_to_managers')
      .eq('org_id', me.org_id),
    (db as any)
      .from('audit_events')
      .select('id, actor_member_id, action, target, at, metadata')
      .eq('org_id', me.org_id)
      .order('at', { ascending: false })
      .limit(200),
  ]);
  return { members, mailboxes, events };
});

const domain = z.string().trim().toLowerCase().regex(/^[a-z0-9-]+(\.[a-z0-9-]+)+$/, 'Not a domain');
const schema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  extra_domains: z.array(domain).max(20).optional(),
  settings: z
    .object({
      reply_hours: z.number().int().min(1).max(720),
      business_hours: z.tuple([z.number().int().min(0).max(23), z.number().int().min(1).max(24)]),
      timezone: z.string().min(1).max(64),
      backfill_days: z.number().int().min(1).max(180),
      paused: z.boolean().default(false),
      invite_only: z.boolean().default(false),
      retention_days: z.number().int().min(0).max(3650).default(0),
    })
    .refine((s) => s.business_hours[0] < s.business_hours[1], 'Business hours must end after they start')
    .refine((s) => {
      try {
        new Intl.DateTimeFormat('en-US', { timeZone: s.timezone });
        return true;
      } catch {
        return false;
      }
    }, 'Unknown timezone')
    .optional(),
});

export const PATCH = route(
  async ({ user, db, input }) => {
    if (isDemo()) return { ok: true, demo: true };
    const me = await memberFor(user.id);
    requireRole(me, 'admin');
    await (db as any).from('orgs').update(input).eq('id', me.org_id);
    await audit(me.org_id, me.id, 'settings_changed', 'org', { fields: Object.keys(input) });
    return { ok: true };
  },
  { schema },
);

export const DELETE = route(
  async ({ user, input }) => {
    if (isDemo()) return { deleted: false, demo: true };
    const me = await memberFor(user.id);
    requireRole(me, 'admin');
    const db = adminClient() as any;
    const { data: org } = await db.from('orgs').select('id, primary_domain').eq('id', me.org_id).single();
    if (input.confirm !== org.primary_domain) {
      throw new HttpError(400, `Type ${org.primary_domain} to confirm.`);
    }

    const { data: boxes } = await db.from('mailboxes').select('id').eq('org_id', org.id);
    let revoked = 0;
    for (const box of boxes ?? []) {
      try {
        const auth = await teamAuth(box.id);
        if (auth.credentials.refresh_token) await auth.revokeToken(auth.credentials.refresh_token);
        revoked++;
      } catch (error) {
        // Already revoked at Google: deleting our copy still goes ahead.
        console.warn('[teams] revoke failed:', (error as Error).message);
      }
    }
    // The audit log is org data too and goes with the org, so the record of
    // this deletion is the server log line below: ids and counts only.
    const { error } = await db.from('orgs').delete().eq('id', org.id);
    if (error) throw new HttpError(500, 'Deletion failed; nothing was removed. Try again.');
    console.info('[teams] org data deleted', JSON.stringify({ org: org.id, by: me.id, mailboxes: boxes?.length ?? 0, revoked }));
    return { deleted: true, mailboxes: boxes?.length ?? 0, revoked };
  },
  { schema: z.object({ confirm: z.string().trim().toLowerCase() }) },
);
