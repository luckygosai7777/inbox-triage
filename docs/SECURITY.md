# Owed for Teams: security and data handling

The reference for the CASA Tier 2 assessment and for pilot customers' security questions. It covers
Owed for Teams (the `teams` branch). The personal app's controls, which Teams reuses, are described
in `web/SECURITY.md`.

Last reviewed: 2026-11-27.

---

## 1. Data flow

```mermaid
flowchart LR
  G[Gmail API<br/>gmail.readonly] -->|messages, read in memory| S[Sync job<br/>Vercel, Singapore]
  S -->|body minus quoted history,<br/>first 4,000 chars| L[LLM API<br/>Anthropic, or paid Gemini]
  L -->|summary + quoted sentence| S
  S -->|rows, quotes, Message-ID metadata| D[(Supabase Postgres<br/>Singapore)]
  U[Team member's browser] -->|HTTPS, session cookie| A[Owed app<br/>Vercel, Singapore]
  A -->|reads through RLS| D
  A -->|drafts only, gmail.compose| G2[Gmail drafts]
```

1. A member signs in with Google, which grants `gmail.readonly` and `gmail.compose`. Nothing else is
   requested: no `gmail.send`, no `gmail.modify`, no `mail.google.com`.
2. The sync job (every 15 minutes, plus "Sync now") lists messages in that mailbox. It first reads
   back a configurable number of days, then follows only new mail through `history.list`.
3. Each message is fetched and parsed **in memory**. A message is used only if someone outside the
   org's domains takes part. Internal-only mail is dropped without being stored.
4. If a model is configured, the body (quoted history stripped, first 4,000 characters) goes to the
   LLM inside an `<untrusted>` fence. The model returns a one-line summary and the sentence it relied
   on. With no model configured, local pattern matching does the same job and nothing leaves our
   servers.
5. A row is kept only if its sentence appears **verbatim** in the email ("quote or nothing"). The
   model never sets a deadline; only the local date parser does, and only when the text states one.
6. The body is then discarded. Only the items in §2 are written.
7. Replies are saved as **Gmail drafts** in the member's own mailbox. Owed never sends mail.

## 2. What is stored, where, and for how long

Everything is in one Supabase Postgres database in `ap-southeast-1` (Singapore). The app runs on
Vercel in `sin1` (Singapore).

| Table | Contents | Mail content? |
|---|---|---|
| `orgs` | name, domains, settings | no |
| `members` | email, name, role, status | no |
| `mailboxes` | address, Gmail history id, sync status, visibility opt-in | no |
| `mailbox_tokens` | Google refresh token, **encrypted** (§3) | no |
| `clients` | client domain (or full address for free-mail senders), display name | no |
| `thread_messages` | RFC 822 Message-ID, thread key, sender address, internal flag, sent time | no subjects, no bodies |
| `ledger_rows` | summary (≤120 chars), **quoted sentence** (≤300 chars), message ids, deadline and the phrase it came from, status | the quote only |
| `row_assignments` | who moved a row to whom, and when | no |
| `audit_events` | who did what, and when; ids and counts only | no |

**Never stored:** message bodies, subjects, attachments (they are never downloaded), and drafts
(written straight into the member's Gmail).

**Retention:**
- An org admin sets `retention_days`. Rows and thread metadata whose email is older than that are
  deleted every 15 minutes, and each deletion is logged with counts only. The default is to keep
  data until it is deleted.
- **Disconnecting a mailbox** revokes Owed's Google access and deletes everything from that mailbox
  at once.
- **Delete all team data** (admin only, confirmed by typing the domain) revokes every mailbox and
  deletes the org; every table cascades.
- Backups: Supabase's own backups, kept for its standard window (see Supabase's documentation for
  the plan in use).

## 3. Encryption

- **In transit:** HTTPS only, with HSTS. Calls to Google, Supabase and the LLM provider are TLS.
- **At rest:** Supabase encrypts its disks. On top of that, Google refresh tokens are encrypted by the
  app with **AES-256-GCM** (`web/src/lib/crypto.ts`) before they reach the database. The key
  (`TOKEN_ENCRYPTION_KEY`) is a Vercel environment variable, never in the repository. Teams staging
  uses its own key, separate from production.

## 4. Access control

- **Tenant isolation:** every Teams table carries `org_id`, with Row Level Security enforced by
  Postgres. Policies call `org_role()`, a `security definer` function that returns the caller's role
  in that org. An application bug therefore returns nothing, not another company's data.
- **Who sees which rows:**
  - A member sees their own rows.
  - A manager or admin also sees rows from mailboxes **whose owner opted in** (off by default, and
    only the owner can change it).
  - A member can see exactly the rows managers see about them.
  - Opening the team views is audit-logged.
- **Server-only tables:** `mailbox_tokens` and `thread_messages` have RLS on and no policies, so no
  signed-in user can read them, even as ciphertext.
- **Column grants** limit what each role may update. For example, a member can change only
  `visible_to_managers` on their own mailbox, so a mailbox can't be moved into another org.
- **Admin actions** (roles, invites, removals, settings, exports, deletions) check the role in the
  route *and* go through RLS.
- **The audit log is append-only:** a trigger refuses updates and deletes, except the cascade when an
  org is deleted.
- **Joining:** the org comes from the `hd` claim in Google's ID token, never from how the email is
  spelled, and consumer Gmail accounts are refused. An admin can set the team to invite-only. A
  removed member can't rejoin.
- **The service-role key** (which bypasses RLS) is used only in server code, after the caller has been
  identified. It is never sent to the browser.

## 5. Application security

| Control | Where |
|---|---|
| CSP with a per-request nonce and `strict-dynamic`; no inline script | `web/src/middleware.ts` |
| CSRF: SameSite=Lax cookies and an Origin check on every mutating request | `web/src/middleware.ts` |
| Sign-in: state + PKCE, in a 10-minute httpOnly cookie | `web/src/lib/oauth.ts` |
| Input validation: Zod on every route | `web/src/lib/api.ts` |
| Parameterised queries only (Supabase query builder; no SQL strings) | all routes |
| Rate limits stored in Postgres: sync 6 per hour, drafts 60 per hour, reassign 120 per hour | the Teams routes |
| Generic error responses; detail stays in server logs | `web/src/lib/api.ts` |
| Prompt injection: model output only fills columns and never triggers an action; content is fenced; deadlines never come from the model | `web/src/lib/llm.ts` |
| Cron routes: bearer secret, compared in constant time | `web/src/lib/cron.ts` |

**Logging:** no email content is logged. Errors are logged by message and stack only (`logSafe`),
because a database error object can quote the row that failed. Audit metadata holds ids, field names
and counts.

## 6. Third parties (sub-processors)

| Provider | Role | Region | Customer mail? |
|---|---|---|---|
| Google | Gmail API, sign-in | — | source of the mail |
| Vercel | hosting, functions, logs | Singapore (`sin1`) | in memory during sync only |
| Supabase | database, auth | Singapore (`ap-southeast-1`) | quotes and metadata (§2) |
| Anthropic (if configured) | extraction | United States | body excerpt per request; no training on API data under its commercial terms |
| Google Gemini, **paid tier only** (if configured) | extraction | Google | the free tier is refused in code, because it may use inputs to improve products |
| GitHub | source code, CI, scheduled trigger | — | none |

## 7. Vulnerability management

- `npm audit` runs on every push and PR and every week (`.github/workflows/security.yml`). High or
  critical advisories in production dependencies fail the build.
- Dependabot opens weekly update PRs for npm and GitHub Actions.
- An OWASP ZAP baseline scan of staging runs on demand (`.github/workflows/zap.yml`), and its high and
  medium findings are fixed before pilots.
- Unit tests cover the security-relevant rules: tenant joining, quote-or-nothing, deadline parsing,
  retention windows, CSV formula defusing and log redaction.

## 8. Incidents

Report a security issue to the contact address on the privacy page (`/privacy`, set from
`CONTACT_EMAIL`). The response steps:
1. Contain: rotate the affected secrets. Revoking a mailbox's Google access is one admin action.
2. Assess which orgs and which tables were affected, from the audit log and the Vercel and Supabase
   logs.
3. Notify the affected customers' admins without undue delay, and within 72 hours where GDPR or
   India's DPDP Act requires it.
4. Write a post-incident note with the cause and the fix.

**Key rotation caveat:** changing `TOKEN_ENCRYPTION_KEY` makes every stored token undecryptable, and
every mailbox would have to reconnect. Rotate it only as part of a confirmed compromise.
