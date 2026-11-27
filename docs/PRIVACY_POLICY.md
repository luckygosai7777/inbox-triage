# Owed for Teams: privacy policy (DRAFT)

> **Draft for review, not legal advice.** Have a lawyer review it before publishing. Bracketed items
> are placeholders. The live site's `/privacy` page covers the personal app, and its entity details
> come from the `LEGAL_*` environment variables. This draft covers Owed for Teams and should be
> merged into that page when Teams launches.

Last updated: [date]

## Who we are

Owed for Teams is operated by [LEGAL_ENTITY_NAME], [LEGAL_ADDRESS] ("Owed", "we"). Contact:
[CONTACT_EMAIL].

Owed for Teams is used by companies ("customers") on Google Workspace. When your employer connects
Owed, **your employer decides** that it is used and controls the team's data. Owed processes that
data on the customer's behalf, under the agreement in `DATA_PROCESSING.md`.

## What Owed accesses

When you connect your mailbox, Google asks you to allow:

| Permission | Why |
|---|---|
| Your name, email address and profile picture (`openid`, `email`, `profile`) | To sign you in and place you in your company's team |
| Read your email (`gmail.readonly`) | To find promises made to and by clients, and client requests not yet answered |
| Manage drafts (`gmail.compose`) | To save a reply you wrote in Owed as a **draft** in your Gmail. Owed never sends email; you send it from Gmail. |

## What we keep, and what we don't

We read messages **in memory** and keep only:
- **For threads with someone outside your company:**
  - the sentence a promise or request came from (300 characters at most);
  - a one-line summary;
  - the client's domain;
  - message identifiers;
  - any deadline stated in the text.
- **Thread metadata:** message identifiers, sender address, whether the sender is internal, and the
  time sent. This is how Owed can tell whether anyone on your team has replied.
- **Account data:** your name, email, role, and your Google access token, which is encrypted.

We **do not** store:
- email bodies;
- subjects;
- attachments;
- any mail from threads that are entirely inside your company.

## Who can see it

- **You** see the rows from your own mailbox and the rows assigned to you.
- **Managers and admins in your company** see rows from your mailbox **only if you turn on "Let
  managers see my client rows"**. It is off until you turn it on, and only you can change it. Owed
  shows you exactly what they can see. Each time a manager opens the team views, it is recorded in
  your company's audit log.
- **Owed staff** do not read your data. The exceptions are when you ask us to (for example, for
  support), to investigate abuse or security incidents, or when the law requires it.

## How we use Google user data

Owed uses Google user data only to provide and improve the user-facing features described here.

**Limited Use.** Owed's use and transfer to any other app of information received from Google APIs
will adhere to the [Google API Services User Data Policy](https://developers.google.com/terms/api-services-user-data-policy),
including the Limited Use requirements. In particular:
- We don't sell it.
- We don't use it for advertising.
- We don't use it to determine creditworthiness or for lending.
- We don't transfer it to others except as needed to provide the service, for security, to comply
  with law, or as part of a merger with notice.
- We don't let humans read it except as described above.
- **We do not use it to develop, improve or train generalized AI or machine-learning models.**

## Service providers

| Provider | Purpose | Location |
|---|---|---|
| Google | Gmail API, sign-in | — |
| Vercel | hosting | Singapore |
| Supabase | database | Singapore |
| [Anthropic / Google Gemini (paid tier)] | reading an email excerpt to find promises; under their terms, **API data is not used for training** | [United States / Google] |

Each processes data only to provide its part of the service.

## Retention and deletion

- Your company's admin can set automatic deletion after a number of days.
- **Disconnect your mailbox** (in Owed) to revoke Owed's Google access and delete everything that
  came from your mailbox immediately.
- Your admin can delete all of your company's Owed data at any time.
- You can also revoke access at any time from your Google Account → Security → Third-party apps.
- Deleted data may remain in encrypted backups for up to [N] days until those expire.

## Your rights

Depending on where you live (for example, under India's DPDP Act 2023 or the GDPR), you can ask to:
- access, correct or delete your data;
- withdraw consent;
- complain to a regulator.

Because your employer controls team data, we may refer requests to them. Contact
[CONTACT_EMAIL] or your company's Owed admin.

## Security

We protect your data with:
- encryption in transit and at rest, plus app-level encryption of Google tokens;
- database-enforced separation between companies;
- an append-only audit log;
- regular security testing.

Details: [link to a public version of SECURITY.md].

## Changes

We'll post changes here and tell admins of material changes before they take effect.
