# Owed for Teams: pilot setup for your Google Workspace admin

For a design-partner company's Workspace admin. It takes about 10 minutes. Owed is still going
through Google's verification, so for the pilot your admin tells Google to trust Owed for your
domain. Until they do, Google blocks the sign-in or shows an "unverified app" warning.

> Google renames Admin console menus from time to time. If a label below doesn't match, search the
> Admin console help for "control which third-party apps access Google Workspace data".

## What Owed will be allowed to do

| Google permission | Used for |
|---|---|
| Read email (`gmail.readonly`) | finding promises and unanswered requests in threads with clients |
| Manage drafts (`gmail.compose`) | saving a reply as a **draft**. Owed never sends email. |
| Name, email, profile | sign-in |

Owed keeps only the quoted sentence and a summary from client threads: no email bodies, subjects or
attachments, and nothing from internal-only threads. Each employee decides whether managers see their
rows. Details: `SECURITY.md`.

## Steps (Workspace super admin)

1. Sign in to **admin.google.com**.
2. Go to **Security → Access and data control → API controls**.
3. Under **App access control**, click **Manage Third-Party App Access**.
4. Click **Add app → OAuth App Name Or Client ID**.
5. Paste Owed's OAuth client ID: `[OWED_PILOT_CLIENT_ID]` and search. Choose **Owed**.
6. Pick who it applies to: the whole organisation, or an organisational unit (OU) holding just the
   pilot users. **An OU is recommended for a pilot.**
7. Set access to **Trusted**, then **Finish** or **Change**.

The change can take up to [a few hours] to apply.

## Then each pilot user

1. Opens `[OWED_TEAMS_URL]/teams` and clicks **Connect my Google Workspace mailbox**.
2. Signs in with their work account and allows the permissions above.
3. Optionally turns on **Let managers see my client rows**.

The first person from your domain becomes the team's Owed admin. They can then:
- invite people;
- set the team to invite-only;
- set reply-time hours and a data-retention window;
- export the audit log;
- delete all team data.

## Removing Owed

- **One person:** in Owed, **Disconnect and delete**. Or Google Account → Security → Third-party
  apps → Owed → Remove access.
- **Everyone:** an Owed admin uses **Delete all team data**. Then, in the Admin console, set Owed to
  **Blocked** under the same API controls screen.

## Open questions we're testing with pilots

- **User cap:** Google limits an unverified app to 100 users in total. We are checking how that limit
  counts users across several trusted pilot domains. Tell us if anyone in your team is refused at
  sign-in.
- **Token expiry:** if Owed's Google project were in "Testing" mode, sign-ins would expire after 7
  days. The pilot project runs in "In production" (unverified) mode to avoid this. If a mailbox stops
  syncing after a week, tell us.
