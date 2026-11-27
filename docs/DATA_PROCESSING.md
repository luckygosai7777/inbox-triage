# Owed for Teams: data processing terms (DRAFT)

> **Draft for review, not legal advice.** It is a starting point for the data processing addendum
> (DPA) pilot customers will ask for. Have it reviewed before anyone signs it. Bracketed items are
> placeholders.

## 1. Roles

- **Customer** (the company using Owed for Teams) is the **controller** (GDPR), or **Data
  Fiduciary** (India DPDP Act), for personal data in its employees' connected mailboxes.
- **[LEGAL_ENTITY_NAME]** ("Owed") is the **processor**, or **Data Processor**, and processes that
  data only on the customer's documented instructions. Those instructions are this agreement and the
  customer's use and settings of the service.

## 2. Processing

| | |
|---|---|
| Subject matter | Finding promises made to and by the customer's clients, and unanswered client requests, in connected Gmail mailboxes |
| Duration | The term of the customer's subscription, plus deletion as in §7 |
| Data subjects | The customer's employees who connect a mailbox, and their external correspondents |
| Categories of data | Names and email addresses; message identifiers and timestamps; single quoted sentences (≤300 characters) and one-line summaries from client threads; deadlines stated in those sentences; audit records of user actions |
| Not processed for storage | Email bodies, subjects, attachments, internal-only threads (read transiently in memory and discarded) |
| Special categories | Not intended. Owed does not seek them out, but a quoted sentence could contain one if a client wrote it |

## 3. Language models

- If a language model is enabled, an excerpt of each relevant email (quoted history removed, first
  4,000 characters) is sent to **[Anthropic, PBC: Claude API, United States]** or **[Google: Gemini
  API, paid tier]**, only to extract the promise or request.
- **No training on customer data:**
  - Owed uses only API tiers whose terms prohibit the provider from training on inputs and outputs.
  - The Gemini **free tier** is refused in code, because its terms allow product improvement and
    human review.
  - Owed itself does not use customer data to train or improve generalized AI or ML models.
- Model output is treated as untrusted: it only fills fields, can never trigger an action, and can
  never set a deadline.

## 4. Sub-processors

| Sub-processor | Purpose | Region |
|---|---|---|
| Vercel Inc. | application hosting | Singapore (`sin1`) |
| Supabase Inc. | database, authentication | Singapore (`ap-southeast-1`) |
| [Anthropic, PBC] | language model API | [United States] |
| Google LLC | Gmail API, sign-in (and Gemini API, if used) | — |

Owed will give customers [30] days' notice of a new sub-processor, so they can object.

## 5. Security measures

Described in `SECURITY.md`. In summary:
- TLS everywhere.
- AES-256-GCM encryption of OAuth tokens.
- Row Level Security isolating each customer.
- Least-privilege Google scopes (read and draft; **never send**).
- An append-only audit log.
- Dependency scanning and dynamic application scanning.
- No email content in logs.
- An annual CASA Tier 2 assessment once Google verification is complete.

## 6. Personal data breaches

Owed will notify the customer's admin without undue delay, and within [48] hours of becoming aware of
a breach affecting customer data. The notice will include what is known about its nature, scope and
likely consequences, and the measures taken. Owed will help the customer meet its own notification
duties.

## 7. Deletion and return

- The customer controls retention, through an automatic deletion window and per-mailbox disconnect.
- An admin can delete all of the customer's data at any time; this also revokes Owed's Google access.
- On termination, Owed deletes the customer's data within [30] days. Backups expire within [N] days.
- An admin can export the audit log as CSV at any time.

## 8. Assistance and audits

Owed will assist with data-subject requests and data protection impact assessments as far as the
service allows. Owed will provide `SECURITY.md`, its CASA assessment letter once issued, and answers
to reasonable security questionnaires. On-site audits are by agreement.

## 9. International transfers

Data is stored in Singapore. If an LLM provider outside the customer's jurisdiction is enabled, the
email excerpts in §3 are transferred there for processing. [Add standard contractual clauses or other
transfer mechanisms as required.]
