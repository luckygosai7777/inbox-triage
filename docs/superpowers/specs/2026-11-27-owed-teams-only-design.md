# Owed becomes the team product only

Date: 2026-11-27. Status: draft for approval.

## Intent

Owed stops being a personal Gmail assistant. The team ledger (today "Owed for Teams") becomes the
whole product, named **Owed**, with "for client teams" as the tagline.

**Why:**
- The brief's market read is that Google's AI Inbox already covers the single person. The gap is the
  team-wide, client-centric, source-quoted, admin-governed ledger.
- One product means one Google Cloud project, one set of scopes, one OAuth verification and one CASA
  assessment a year, about $540 instead of two.
- It settles decision D1: no Send anywhere, and no `gmail.send`.

The owner is the only user of the personal app, so retiring it affects nobody else.

## Goals

- getowed.online presents and runs only the team product, named "Owed".
- Google scopes are only `openid email profile gmail.readonly gmail.compose`.
- The personal code, the personal scheduled jobs and the personal data are gone.
- Verification documents describe one product and one project.
- Tests and the build pass; the site is checked in a real browser at phone and desktop widths.

## Non-goals

- Phase 4 features (handover, shared addresses, SSO). They come later, after Google's approval.
- Billing. Pricing copy says "free during the pilot" and nothing more.
- Redesigning the team app's screens beyond renaming and the route moves.

## Anti-goals (a failure even if it works)

- Any surviving path that sends mail, or any request for `gmail.send` or `calendar.readonly`.
- Copy that still promises personal features (Inbox, Schedule, Send, digest).
- Breaking sign-up: the `handle_new_user` trigger inserts into `profiles`, so it must go before
  `profiles` is dropped.
- Dropping something Teams still needs: `rate_limits` (used by `route()` in `lib/api.ts`) and
  `touch_updated_at()` (used by `003_teams.sql`).

## Constraints (standing rules)

- Never push or merge without asking; `main` auto-deploys getowed.online.
- Stage files by name; never `git add -A`; never force-push; never commit secrets.
- Ask before anything irreversible: running the data-dropping migration on production, changing
  scopes or the consent screen on the live Google Cloud project.
- Don't loosen the CSP. Fonts only through next/font. Keep `await connection()` in the root layout.
  Don't use drei's `<Text>`. New dependencies at exact versions (none expected). Copy stays truthful.
- Do not regenerate `TOKEN_ENCRYPTION_KEY`.

## Approaches

| | Approach | Trade-off | Verdict |
|---|---|---|---|
| A | Delete the personal app; Teams becomes the whole site | Most deletion now; leaves one clean product for reviewers and the CASA scan | **Chosen** |
| B | Hide the personal app behind a switch | Least work, but the send code and scopes stay in the code reviewers and scanners read, and the brief forbids `gmail.send` | Rejected |
| C | Start a fresh app | Loses the working deploy, domain setup and paper design | Rejected |

The owner chose A and the name "Owed".

## Design

### Routes

| URL | After |
|---|---|
| `/` | The current `/for-teams` page, renamed to Owed. The letters intro stays in front of it if its words carry no personal claims (they don't today). |
| `/app`, `/app/clients`, `/app/owners`, `/app/admin` | The team app, moved from `/teams/*` |
| `/teams/*`, `/for-teams` | Permanent redirects to `/app/*` and `/` (in `next.config` redirects) |
| `/login` | "Sign in with Google Workspace", which starts the one Google flow |
| `/pricing` | Removed; redirect to `/`. "Free during the pilot" lives on the homepage. |
| `/privacy`, `/terms` | Rewritten for the team product, from `docs/PRIVACY_POLICY.md` (legal review still the owner's) |
| `/api/teams/*` | Unchanged paths (internal), to keep the diff small |
| `/api/cron/teams-sync` | Unchanged |

### Deleted

- **Pages:** `app/app/*` (personal Inbox, Ledger, Schedule, Settings, Thread) and `app/pricing`.
- **API routes:** `api/account`, `commitments`, `cron/sync`, `cron/digest`, `diagnostics/ai`, `draft`,
  `export`, `mail`, `schedule`, `send`, `sync`, `thread/[id]`.
- **Components:** `Composer`, `Inbox`, `Ledger`, `Schedule`, `Settings`, `Thread`, `Shell` (if only
  personal pages use it), `CountUp` (if unused), and the personal landing sections.
- **Libraries:** `composer`, `digest`, `email`, `gmail`, `scheduler`, `search`, `voice`, `url` (if
  unused). The personal functions in `llm.ts` go too; keep only what `lib/teams/extract.ts` calls.
  `commitments.ts` and `parsing.ts` stay where Teams imports them.
- **Personal fixtures** in `lib/demo.ts` (keep `isDemo`).
- **Vercel crons** for `/api/cron/sync` and `/api/cron/digest` in `vercel.json`.
- **Tests** for deleted code.
- **Env vars:** `TEAMS_ENABLED`, `TEAMS_GOOGLE_CLIENT_*`, `SCHEDULE_*`, `DORMANT_*`, `CAMPAIGN_*`, and
  any digest-only email settings.

### Auth and scopes

- One scope list: `openid email profile gmail.readonly gmail.compose`. `GOOGLE_SCOPES` and
  `TEAMS_SCOPES` merge into one.
- The callback's personal branch (the `profiles` upsert with the refresh token) goes. Every sign-in
  runs `connectTeamMailbox`.
- The `teams~`/`teamsc~` state prefixes and `isTeamsState` collapse to one flow. Keep the
  consent-on-demand logic (`select_account` first, retry once with `prompt=consent`).
- The separate Teams client (`bd0414e`) is removed. One project is now enough, so the code uses
  `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` only.
- **Builder's call:** reuse the existing live Google Cloud project. It already holds the domain, the
  authorized domains and the redirect URI. The owner changes its Data Access scopes and renames the
  app to "Owed" in the console (an irreversible console step, so the owner does it).
- Middleware protects `/app` only. `/login` redirects signed-in members to `/app`.

### Data retirement (production, owner-approved, run once)

1. The owner removes Owed's personal Google access at myaccount.google.com → Security → Third-party
   access. That revokes the refresh token stored in `profiles`, so no code is needed.
2. Deploy the new code (merge to `main`, with approval). Nothing reads the personal tables after
   that.
3. Run `web/supabase/005_retire_personal.sql`:
   - drop the trigger `on_auth_user_created` and the function `handle_new_user`;
   - drop the `campaigns` and `commitments` touch triggers;
   - drop the tables `campaign_log`, `campaign_recipients`, `campaign_documents`, `campaigns`,
     `slot_assignments`, `calendar_slots`, `vip_senders`, `subscriptions`, `commitments`, `messages`,
     `threads`, `profiles`;
   - keep `rate_limits`, `touch_updated_at()`, `pgcrypto` and every Teams table.

   Run it on staging first.
4. `schema.sql` becomes the fresh-install file: `pgcrypto`, `rate_limits`, `touch_updated_at`, then
   003 and 004 in order. Mark the old personal files as historical, or fold everything in.

### Naming and copy

- "Owed for Teams" becomes "Owed" in the UI, metadata, the Marketplace listing, the verification
  checklist, the icons/banner (the banner drops "for Teams") and the screenshots, which are
  regenerated.
- The homepage keeps the "in pilot" label and the pilot `mailto:` CTA.
- The trust copy loses every "you can press Send" line. "Owed never sends email" is now true
  everywhere.

### Docs

- `VERIFICATION_CHECKLIST.md` §0: one project, decided. The homepage becomes
  `https://www.getowed.online/`, and the app name becomes "Owed".
- `MARKETPLACE_LISTING.md`: the name "Owed", and the universal navigation URL `/app`.
- `AUDIT.md`: mark D1 as decided (drafts only; the personal app is retired).
- `TEAMS_SETUP.md`, `PILOT_ADMIN_SETUP.md`: update the paths from `/teams` to `/app`, and drop
  `TEAMS_ENABLED`.
- `CONTEXT.md` "The look" and the login logo (known leftovers): fix while touching those files.

## Left to the builder

- The commit order (suggested: routes and redirects → deletion → auth merge → copy rename →
  migration 005 → docs → regenerated assets).
- Whether `Shell`, `CountUp` and `url.ts` are still used. Grep, then delete or keep.
- The exact wording of the new homepage hero, within "truthful".
- Verification: unit tests, `next build`, and Playwright screenshots of `/`, `/login`, `/app` (demo)
  at 1440 and 390 with no overflow, plus a grep showing no `messages.send`, `drafts.send`,
  `gmail.send` or `calendar` left.

## Owner's steps (not code)

1. Approve the push to `origin/teams` and later the merge to `main`.
2. Google Cloud console: remove `gmail.send` and `calendar.readonly` from Data Access, add
   `gmail.compose`, and rename the app to "Owed".
3. Revoke personal access (Data retirement step 1). Approve running 005 on production.
4. Vercel: remove the obsolete env vars after the deploy.
