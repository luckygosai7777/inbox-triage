/**
 * Fixture data for Owed for Teams in demo mode (DEMO_MODE=true, never in a
 * production build; see lib/demo.ts). Lets the Teams screens be clicked
 * through locally with no Supabase project and no Google account.
 * Changes made in demo mode are accepted and forgotten.
 */
import { rollupByClient, rollupByOwner, type TeamRow } from './rollup';
import { replySettings, replyWait } from './sla';

const DAY = 86_400_000;
const ago = (days: number) => new Date(Date.now() - days * DAY).toISOString();
const ahead = (days: number) => new Date(Date.now() + days * DAY).toISOString();

const settings = { reply_hours: 24, business_hours: [9, 18] as [number, number], timezone: 'Asia/Kolkata', backfill_days: 30 };

const MEMBERS: Record<string, string> = { m1: 'Ravi Menon', m2: 'Priya Shah', m3: 'Sam Okafor' };
const CLIENTS: Record<string, string> = { c1: 'acme.example', c2: 'brightline.example', c3: 'northwind.example' };

function row(
  id: string,
  direction: TeamRow['direction'],
  owner: string,
  client: string,
  summary: string,
  quote: string,
  sentDaysAgo: number,
  deadline: string | null = null,
  phrase = '',
) {
  return {
    id,
    direction,
    status: 'open' as const,
    owner_member_id: owner,
    client_id: client,
    mailbox_id: owner === 'm2' ? 'b2' : 'b1',
    summary,
    source_quote: quote,
    source_message_id: `<${id}@demo>`,
    gmail_thread_id: id,
    source_sent_at: ago(sentDaysAgo),
    deadline,
    deadline_phrase: phrase,
    confidence: deadline ? 'high' : 'low',
    created_at: ago(sentDaysAgo),
  };
}

const ROWS = [
  row('r1', 'we_owe', 'm1', 'c1', 'Send Acme the revised proposal', 'I’ll send the revised proposal over by Friday.', 8, ago(3), 'by Friday'),
  row('r2', 'unanswered_ask', 'm1', 'c1', 'Acme asked for the Q3 invoice copy', 'Could you resend the Q3 invoice? Finance needs it.', 4),
  row('r3', 'they_owe', 'm2', 'c2', 'Brightline will return the signed SOW', 'We’ll get the signed SOW back to you on the 4th.', 2, ahead(4), 'on the 4th'),
  row('r4', 'we_owe', 'm2', 'c2', 'Share the launch timeline with Brightline', 'I will share the launch timeline tomorrow.', 1, ahead(0.3), 'tomorrow'),
  row('r5', 'unanswered_ask', 'm2', 'c3', 'Northwind wants a call slot next week', 'Can we lock a call for next week? Tuesday works.', 0.2),
  row('r6', 'we_owe', 'm1', 'c3', 'Fix the broken export for Northwind', 'I’ll fix the export issue and confirm.', 12),
];

export function demoMe() {
  return {
    member: { id: 'm1', org_id: 'demo', email: 'ravi@studio.example', name: MEMBERS.m1, role: 'admin' },
    org: { name: 'Studio', primary_domain: 'studio.example', extra_domains: [], settings },
    myMailbox: {
      id: 'b1',
      email: 'ravi@studio.example',
      sync_status: 'ok',
      sync_error: '',
      last_synced_at: ago(0.01),
      visible_to_managers: true,
    },
    coverage: { connected: 2, members: 3, visibleToManagers: 2 },
  };
}

export function demoLedger() {
  const reply = replySettings(settings);
  const rows = ROWS.map((r) => ({
    ...r,
    link: 'https://mail.google.com/',
    mine: r.owner_member_id === 'm1',
    fromMyMailbox: r.mailbox_id === 'b1',
    reply: replyWait(r, reply),
  }));
  const names = {
    clients: new Map(Object.entries(CLIENTS)),
    members: new Map(Object.entries(MEMBERS)),
  };
  return {
    rows,
    replyHours: reply.reply_hours,
    byClient: rollupByClient(rows, names),
    byOwner: rollupByOwner(rows, names.members),
    clients: CLIENTS,
    members: MEMBERS,
  };
}

export function demoAdmin() {
  return {
    members: [
      { id: 'm1', email: 'ravi@studio.example', name: MEMBERS.m1, role: 'admin', status: 'active' },
      { id: 'm2', email: 'priya@studio.example', name: MEMBERS.m2, role: 'manager', status: 'active' },
      { id: 'm3', email: 'sam@studio.example', name: '', role: 'member', status: 'invited' },
    ],
    mailboxes: [
      { id: 'b1', member_id: 'm1', email: 'ravi@studio.example', sync_status: 'ok', visible_to_managers: true },
      { id: 'b2', member_id: 'm2', email: 'priya@studio.example', sync_status: 'ok', visible_to_managers: true },
    ],
    events: [
      { id: 3, action: 'row_viewed', target: 'ledger', at: ago(0.05), actor_member_id: 'm2', metadata: { rows: 4 } },
      { id: 2, action: 'mailbox_connected', target: 'priya@studio.example', at: ago(1), actor_member_id: 'm2', metadata: {} },
      { id: 1, action: 'mailbox_connected', target: 'ravi@studio.example', at: ago(2), actor_member_id: 'm1', metadata: {} },
    ],
  };
}
