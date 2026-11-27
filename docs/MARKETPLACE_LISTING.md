# Owed for Teams: Google Workspace Marketplace listing

Values for the Marketplace SDK, in the **same Cloud project** as the verified OAuth client
(`VERIFICATION_CHECKLIST.md` §0). From Google's docs, checked 2026-11-27:

- "Your app listing cannot be approved until your app's OAuth verification is complete." You can
  fill this in while verification runs.
- Public apps are reviewed by the Marketplace team.
- **Visibility (public or private) can't be changed after publishing.**
- The scopes here must exactly match the OAuth consent screen's scopes.

Enable it at Google Cloud console → APIs & Services → **Google Workspace Marketplace SDK**.

## App Configuration

| Field | Value |
|---|---|
| App visibility | **Public** (permanent). Choose Private only for an internal-only test listing; that needs a Cloud project inside a Workspace org, and it can never become public. |
| Installation settings | **Admin Only Install**. Owed for Teams is a company tool: the admin installs it for the domain, an OU or a group, and approves the scopes for everyone. Individuals can still connect directly at `/teams` if their admin allows the app. |
| App integration | **Web app** |
| Universal navigation URL | `https://www.getowed.online/teams` |
| OAuth scopes | `openid`, `https://www.googleapis.com/auth/userinfo.email`, `https://www.googleapis.com/auth/userinfo.profile`, `https://www.googleapis.com/auth/gmail.readonly`, `https://www.googleapis.com/auth/gmail.compose` (exactly the consent screen's list) |
| Developer name | [LEGAL_ENTITY_NAME] |
| Developer website | `https://www.getowed.online` |
| Developer email | [CONTACT_EMAIL] (not shown publicly) |
| Trader status | answer for your business (needed for EEA buyers) |
| Developer address | [LEGAL_ADDRESS] (needed if you declare trader) |

**Consent after an admin install:** Teams sign-in no longer forces the consent screen (`e7c7797`).
It asks with `prompt=select_account`, and returns once with `prompt=consent` only if Google gives no
refresh token and Owed holds none. Confirm in the pilot that an admin-installed user is not asked
again; Google's pages don't say how refresh tokens behave in this case.

## Store listing

| Field | Value |
|---|---|
| App name | Owed for Teams |
| Category | Productivity (alternative: Business tools) |
| Languages | English |
| Pricing | Free during the pilot. Change it when billing exists. |

**Short description** (check the form's character counter):

> Every promise your team made to a client, in one list: what you owe, what clients owe you, and what
> nobody answered, each with the sentence it came from.

**Detailed description:**

> Owed for Teams reads your team's client threads in Gmail and builds one list of what is owed:
>
> • Promises your team made to clients ("I'll send the proposal by Friday")
> • Promises clients made to you ("We'll return the signed SOW on the 4th")
> • Client requests no teammate has answered yet
>
> Every row shows the exact sentence it came from and opens the email in Gmail. A deadline appears
> only when the email states one; Owed never guesses dates.
>
> For managers: a view per client ("Acme: we owe 3, Ravi 2 and Priya 1, oldest 6 days late") and per
> person, plus an alert when a client request has had no reply from anyone after your reply time
> (24 business hours by default). Nothing to configure.
>
> Built for trust:
> • Owed never sends email. Replies are saved as drafts in your Gmail; you send them yourself.
> • Only threads with people outside your company are read for rows. Email bodies are not stored.
> • Each employee decides whether managers see their rows, and can see exactly what managers see.
> • Append-only audit log, data retention settings, and one-click deletion for admins.
> • Your email is never used to train AI models.
>
> Owed sits beside Gmail. Your team keeps working where it already works.

**Graphic assets** (generated from the app; regenerate after UI changes):

| Asset | File | Required size |
|---|---|---|
| Icon | `docs/marketplace/icon-128.png` | 128×128 |
| Icon | `docs/marketplace/icon-96.png` | 96×96 (web apps) |
| Icon | `docs/marketplace/icon-48.png` | 48×48 (web apps) |
| Icon | `docs/marketplace/icon-32.png` | 32×32 |
| Card banner | `docs/marketplace/banner-220x140.png` | 220×140 |
| Screenshots | `docs/marketplace/screenshot-1-my-rows.png` … `screenshot-5-for-teams.png` | 1280×800, 1–5 of them |

- **Icons:** square, transparent background, no Google trademarks.
- **Screenshots:**
  - They use demo data (fictional companies), with square corners and no padding.
  - **At least one must show the integration with Google services.** Use
    `screenshot-3-draft-to-gmail.png` (a reply being saved to Gmail drafts), or replace it with a
    real Gmail Drafts screenshot from a test account.

**Support links:**

| Link | URL |
|---|---|
| Terms of service | `https://www.getowed.online/terms` |
| Privacy policy | `https://www.getowed.online/privacy` (must cover Teams first; see the checklist §1.8) |
| Support | `https://www.getowed.online/for-teams` or a `mailto:` support address |
| Help / setup for admins | host `PILOT_ADMIN_SETUP.md` as a page, or link the support address |

A broken link, or a privacy link that points to a support page, gets a listing rejected.

## Submit

Store Listing → **Publish**. While OAuth verification is pending, the SDK shows "OAuth verification
is required for sensitive or restricted scopes". Once verification completes, publish again; the
Marketplace review follows.
