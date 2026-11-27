-- Owed for Teams, Phase 2 (pilot readiness). Run after 003_teams.sql, staging first.
-- Additive and safe to re-run.

-- When the source email was sent. The reply-time clock and retention both need
-- it; created_at is only when sync first saw the row (a backfill sees old mail today).
alter table public.ledger_rows add column if not exists source_sent_at timestamptz;

update public.ledger_rows r
   set source_sent_at = t.sent_at
  from public.thread_messages t
 where t.org_id = r.org_id
   and t.message_id = r.source_message_id
   and r.source_sent_at is null;

create index if not exists ledger_rows_sent_idx on public.ledger_rows (org_id, source_sent_at);
create index if not exists thread_messages_sent_idx on public.thread_messages (org_id, sent_at);

-- Exporting the audit log is itself an audited action.
alter table public.audit_events drop constraint if exists audit_events_action_check;
alter table public.audit_events add constraint audit_events_action_check check (action in (
  'row_viewed', 'row_reassigned', 'draft_created', 'mailbox_connected',
  'mailbox_disconnected', 'settings_changed', 'data_deleted', 'audit_exported'));

-- New org settings live in orgs.settings (jsonb) and need no column:
--   paused          boolean  stop syncing every mailbox in the org
--   invite_only     boolean  only invited addresses may join on sign-in
--   retention_days  integer  delete rows and thread metadata older than this (0 = keep)
