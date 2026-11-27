/** GET /api/teams/admin/audit — the org's whole audit log as CSV (admin). Read through RLS. */
import { isDemo } from '@/lib/demo';
import { NextResponse } from 'next/server';

import { route } from '@/lib/api';
import { toCsv } from '@/lib/teams/admin';
import { audit, memberFor, requireRole } from '@/lib/teams/context';

export const GET = route(async ({ user, db }) => {
    if (isDemo()) return new NextResponse('id,at,actor,action,target,details\r\n', { headers: { 'Content-Type': 'text/csv' } });
  const me = await memberFor(user.id);
  requireRole(me, 'admin');
  const [{ data: events }, { data: members }] = await Promise.all([
    (db as any)
      .from('audit_events')
      .select('id, actor_member_id, action, target, at, metadata')
      .eq('org_id', me.org_id)
      .order('at', { ascending: true })
      .limit(50_000),
    (db as any).from('members').select('id, email').eq('org_id', me.org_id),
  ]);
  const email = new Map((members ?? []).map((m: any) => [m.id, m.email]));
  const csv = toCsv([
    ['id', 'at', 'actor', 'action', 'target', 'details'],
    ...(events ?? []).map((e: any) => [
      e.id,
      e.at,
      e.actor_member_id ? (email.get(e.actor_member_id) ?? e.actor_member_id) : 'system',
      e.action,
      e.target,
      JSON.stringify(e.metadata ?? {}),
    ]),
  ]);
  await audit(me.org_id, me.id, 'audit_exported', 'audit_log', { events: events?.length ?? 0 });
  return new NextResponse(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="owed-audit-${new Date().toISOString().slice(0, 10)}.csv"`,
      'Cache-Control': 'no-store',
    },
  });
});
