# Owed for Teams: Google verification checklist

Everything needed to submit **Owed for Teams** for Google OAuth verification (restricted scopes) and
the CASA Tier 2 security assessment. You submit; this file has the values to paste and the order to
work in. Checked against Google's docs on 2026-11-27. Where Google's own pages disagree with this
file, follow Google ([Manage App Data Access](https://support.google.com/cloud/answer/15549135)).

---

## 0. Decide first: one Google Cloud project or two

Verification, the Marketplace listing and the CASA assessment all belong to **one Google Cloud
project**. The scopes on its consent screen must exactly match the scopes in the Marketplace SDK.

| | Personal Owed (live) | Owed for Teams |
|---|---|---|
| Scopes | `gmail.readonly`, `gmail.send`, `calendar.readonly` | `gmail.readonly`, `gmail.compose` |
| Homepage | `https://www.getowed.online` | `https://www.getowed.online/for-teams` |

**Recommendation:** use a **separate project for Teams** ("Owed for Teams"). The code supports this
since `bd0414e`, through `TEAMS_GOOGLE_CLIENT_ID` and `TEAMS_GOOGLE_CLIENT_SECRET`.
- **Why:** each project then asks only for what its product uses, which is the first thing reviewers
  check.
- **Cost:** two verifications and two CASA assessments a year, at about $540 each on TAC Security's
  Basic plan (check the current price).
- **Alternative:** if the personal app goes drafts-only (decision D1 in `AUDIT.md`), both products
  could share one project and one assessment.

## 1. Before submitting: make Teams real on production

Google reviews the production app: the Marketplace says "Your web app must be in production and fully
functional." In order:

1. **Domain ownership.** In Search Console, verify `getowed.online` as a **Domain property** (the TXT
   record is already on Cloudflare). Use an account that is an **Owner** of the Teams Cloud project.
2. **Teams Cloud project.** Under Google Auth Platform, set:

   | Field | Value |
   |---|---|
   | Audience | **External**, publishing status **In production** |
   | Data Access | `openid`, `email`, `profile`, `.../auth/gmail.readonly`, `.../auth/gmail.compose`, nothing else |
   | Clients | Web application. Redirect URI: `https://www.getowed.online/auth/callback` |

3. **Supabase (production) → Authentication → Providers → Google.** Add the Teams client ID to the
   authorized client IDs (comma-separated, after the personal one). Without it, Supabase rejects
   Teams ID tokens.
4. **Production database.** Run `web/supabase/003_teams.sql`, then `004_teams_phase2.sql`. Both only
   add tables and columns; the personal tables are untouched. Run them on staging first if you
   haven't.
5. **Vercel → Production environment:**
   - `TEAMS_ENABLED=true`;
   - `TEAMS_GOOGLE_CLIENT_ID` and `TEAMS_GOOGLE_CLIENT_SECRET` (the Teams client).
6. **Merge `teams` into `main`**, which deploys getowed.online.
7. **Smoke test** with a Workspace account:
   1. Connect a mailbox at `/teams`.
   2. Rows appear with quotes.
   3. "Open in Gmail" works.
   4. "Save as Gmail draft" puts a draft in Gmail.
   5. Disconnect deletes everything.
   6. `/api/health` shows the Teams variables.
8. **Privacy policy.** Merge the Teams sections of `docs/PRIVACY_POLICY.md` into the live `/privacy`
   page, **after legal review**. Reviewers check that the policy covers what the app does with Gmail
   data and carries the Limited Use statement.

## 2. Branding (Google Auth Platform → Branding)

| Field | Value |
|---|---|
| App name | `Owed for Teams` (must match the homepage and the video) |
| User support email | your support address |
| App logo | `docs/marketplace/icon-128.png` scaled to 120×120. Uploading a logo starts brand verification; skip it if you want to go faster. |
| Application home page | `https://www.getowed.online/for-teams` |
| Privacy policy | `https://www.getowed.online/privacy` |
| Terms of service | `https://www.getowed.online/terms` |
| Authorized domains | `getowed.online` |
| Developer contact | your email |

Then click **Verify branding**. Brand verification takes about 2–3 business days.

## 3. Scope justifications (paste into Data Access)

**`https://www.googleapis.com/auth/gmail.readonly`**

> Owed for Teams shows a company the promises its team made to clients, the promises clients made to
> the team, and client requests that no teammate has answered. To find them it reads messages in
> threads that include someone outside the company (threads entirely inside the company are skipped).
> It stores only the one sentence a promise or request came from, a one-line summary, the client's
> domain and message identifiers. It reads the Message-ID, In-Reply-To and References headers of
> sent and received mail so it can tell whether any connected teammate has replied to a client.
> Email bodies are processed in memory and not stored. The narrower gmail.metadata scope can't be
> used because it doesn't return message bodies, and the promise sentence is in the body.
> The user-facing features this enables: the team ledger of client promises with source quotes, the
> per-client and per-person manager views, and the unanswered-client-request alert.

**`https://www.googleapis.com/auth/gmail.compose`**

> When a user writes a reply to a client inside Owed for Teams, Owed saves it as a draft in that
> user's own Gmail (users.drafts.create) so they can review and send it from Gmail. Owed never sends
> email: it doesn't request gmail.send and never calls messages.send or drafts.send. gmail.compose is
> the narrowest scope that allows creating drafts. The user-facing feature this enables: "Save as
> Gmail draft" on each ledger row.

**`openid`, `email`, `profile`**: sign-in. Owed places the user in their company's team using the
Workspace domain in Google's ID token.

**How the data is protected** (Google may ask): see `docs/SECURITY.md` (encryption, row-level
isolation between companies, retention, audit log, no training on user data).

## 4. Demo video (unlisted YouTube link)

Google asks that the video cover **every OAuth client in the project** and show the **consent flow**
and how **each scope** is used in the app. Record the production site, in English, at 1080p, about
3–5 minutes, with narration or captions.

1. **App and identity (15 s).** Open `https://www.getowed.online/for-teams`. Show the app name, the
   permissions table, and the privacy policy link.
2. **Consent flow (45 s).** Go to `/teams` and click **Connect my Google Workspace mailbox**.
   - Zoom into the **address bar** so the `client_id=` value is readable. It must match the client
     in the project.
   - Show the consent screen listing "Read your email" and "Manage drafts".
   - Use a Workspace test account and click **Allow**.
3. **`gmail.readonly` in use (90 s).**
   1. **Sync now**: rows appear.
   2. Point at a **We owe** row: its quote, the client, the postmark deadline.
   3. Click **Open in Gmail** and show the same sentence in the real email.
   4. Show an **Unanswered ask** with "No reply from anyone for … business hours".
   5. Show **Clients** and **People**: the manager views exist only for mailboxes whose owners
      opted in. Show the toggle.
   6. Say on screen: *internal-only threads are skipped; bodies are not stored.*
4. **`gmail.compose` in use (60 s).**
   1. On a row, click **Draft a reply**, type a reply, then **Save as Gmail draft**.
   2. Switch to Gmail → **Drafts** and show the draft in the right thread.
   3. Say: *Owed only saves drafts; the user sends from Gmail. Owed has no permission to send.*
5. **Data controls (30 s).**
   1. Show **Disconnect and delete**, which revokes access and deletes data.
   2. Show the admin's **Delete data older than** setting and **Delete all team data**.

Keep test data realistic but not real client mail. A second Workspace you control works well.

## 5. CASA Tier 2

Every Gmail read scope is **restricted**, so once data reaches Owed's servers a yearly security
assessment through the App Defense Alliance's CASA is required.

1. **Wait for Google's email.** Google tells you the tier, usually Tier 2 for this kind of app.
   Sources disagree on whether it comes before or after Google's own review, so follow the email.
2. **Choose an authorized lab.**
   - **TAC Security** ("ESOF AppSec ADA CASA") lists Tier 2 Basic at $540 per app per year, though
     another TAC page says $675, so confirm before paying.
   - Other authorized labs are listed on `appdefensealliance.dev`.
3. **Prepare evidence:**
   - `docs/SECURITY.md`: data flow, storage, encryption, access, incidents.
   - A ZAP baseline report from `.github/workflows/zap.yml`, with high and medium findings fixed.
   - `npm audit` output from `.github/workflows/security.yml`.
   - Answers to the lab's self-assessment questionnaire. Most answers are in `SECURITY.md`.
4. **Complete the lab's scan**, fix what it finds, and rescan. Allow 2–3 weeks plus your fixing
   time.
5. **The lab sends Google a Letter of Validation (LOV).** Verification then completes.
6. **Renewal:** every **12 months** from the LOV date. Put the date in a calendar. Adding a new
   restricted scope later can trigger a new assessment.

## 6. After approval

- Remove the "in pilot" label from `/for-teams` when you're ready to accept anyone.
- Revisit two pilot-era shortcuts:
  - the first person from a domain becomes its admin (`lib/teams/connect.ts`);
  - managers' "Open in Gmail" uses a Message-ID search.
- Publish the Marketplace listing (`MARKETPLACE_LISTING.md`). It can be prepared while verification
  is in progress, but Google won't approve it until verification is done.
