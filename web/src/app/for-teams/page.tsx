import type { Metadata } from 'next';
import Link from 'next/link';

import Footer from '@/components/Footer';
import MarketingNav from '@/components/MarketingNav';
import Paper from '@/components/public/Paper';
import { SectionIntro, TrustGrid } from '@/components/public/sections';
import { Slip, StampFor, type PromiseRow } from '@/components/public/stamps';
import { TypeOnce } from '@/components/public/type';
import { legalDetails } from '@/lib/legal';

/*
 * The public page for Owed for Teams. It is also the homepage Google's OAuth
 * verification reviews for the Teams project, so it must say plainly what the
 * app does with each permission it asks for (the table below). Every claim
 * here is something the code does; see docs/SECURITY.md.
 */
export const metadata: Metadata = {
  title: 'Owed for Teams — every promise your team made to a client',
  description:
    'Owed for Teams reads client threads in Google Workspace and lists what your team promised, what clients promised, and what nobody answered, each with its source sentence.',
  robots: { index: true, follow: true },
};

const EXAMPLES: { label: string; p: PromiseRow }[] = [
  {
    label: 'We owe',
    p: {
      what: 'Send Acme the revised proposal',
      who: 'Ravi, to Acme',
      quote: '“I’ll send the revised proposal over by Friday.”',
      when: '3 days late',
      late: true,
      day: 'FRI',
    },
  },
  {
    label: 'They owe us',
    p: {
      what: 'Brightline returns the signed SOW',
      who: 'Tom at Brightline, to Priya',
      quote: '“We’ll get the signed SOW back to you on the 4th.”',
      when: 'Due on the 4th',
      late: false,
      day: '4TH',
    },
  },
  {
    label: 'Unanswered ask',
    p: {
      what: 'Northwind wants a call slot',
      who: 'Anna at Northwind, to the team',
      quote: '“Can we lock a call for next week?”',
      when: 'No reply from anyone for 31 business hours',
      late: true,
    },
  },
];

const SCOPES = [
  {
    scope: 'Read your email (gmail.readonly)',
    why: 'To find promises and requests in threads with people outside your company, and to tell whether any teammate has replied. Internal-only threads are skipped; bodies are read in memory and not stored.',
  },
  {
    scope: 'Manage drafts (gmail.compose)',
    why: 'To save a reply you wrote in Owed as a draft in your own Gmail. Owed never sends email; you read the draft and send it from Gmail.',
  },
  {
    scope: 'Your name and email (openid, email, profile)',
    why: 'To sign you in and place you in your company’s team, using the Workspace domain Google confirms.',
  },
];

export default function ForTeamsPage() {
  const contact = legalDetails().privacyEmail;
  return (
    <Paper>
      <MarketingNav />

      <main className="tw-root tw:text-base tw:leading-normal">
        <section className="tw:mx-auto tw:max-w-6xl tw:px-6 tw:pb-16 tw:pt-10 tw:lg:pt-16">
          <p className="tw:text-sm tw:font-medium tw:text-ink-soft">Owed for Teams · in pilot</p>
          <TypeOnce
            as="h1"
            start
            cps={30}
            text="Every promise your team made to a client, in one list"
            className="tw:mt-4 tw:max-w-4xl tw:font-serif tw:text-[2.4rem] tw:font-semibold tw:leading-[1.1] tw:tracking-tight tw:text-ink tw:sm:text-[3.2rem]"
          />
          <p className="tw:mt-5 tw:max-w-2xl tw:text-lg tw:leading-8 tw:text-ink-soft">
            Owed for Teams reads your team’s client threads in Gmail and lists what you promised, what clients promised
            you, and what they asked that nobody has answered. Each row carries the sentence it came from. It sits
            beside Gmail; your team keeps working where it already works.
          </p>
          <div className="tw:mt-8 tw:flex tw:flex-wrap tw:items-center tw:gap-4">
            {contact && (
              <a
                href={`mailto:${contact}?subject=${encodeURIComponent('Owed for Teams pilot')}`}
                className="tw:rounded-full tw:bg-accent tw:px-6 tw:py-3 tw:font-semibold tw:text-white tw:no-underline"
              >
                Ask to join the pilot
              </a>
            )}
            <Link href="/privacy" className="tw:font-medium tw:text-ink tw:underline tw:underline-offset-4">
              Privacy policy
            </Link>
          </div>
        </section>

        <SectionIntro
          title="Three kinds of row, ordered by lateness"
          body="A promise someone on your side made, a promise a client made to you, and a client request no teammate has answered yet. A date appears only when the email states one."
        />
        <ul className="tw:mx-auto tw:mt-12 tw:grid tw:max-w-6xl tw:gap-8 tw:px-6 tw:lg:grid-cols-3">
          {EXAMPLES.map(({ label, p }) => (
            <li key={label}>
              <p className="tw:mb-3 tw:text-sm tw:font-semibold tw:text-ink-soft">{label}</p>
              <Slip p={p} stamp={<StampFor p={p} cancel={1} />} />
            </li>
          ))}
        </ul>
        <p className="tw:mx-auto tw:mt-6 tw:max-w-6xl tw:px-6 tw:text-sm tw:text-ink-faint">Example rows.</p>

        <section className="tw:mt-24">
          <SectionIntro
            title="What a manager sees"
            body="Per client and per person, from the mailboxes whose owners chose to share. A client ask with no reply from anyone after your reply time (24 business hours unless you change it) is flagged, with nothing to configure."
          />
          <div className="tw:mx-auto tw:mt-10 tw:grid tw:max-w-6xl tw:gap-4 tw:px-6 tw:font-mono tw:text-[0.9rem] tw:leading-7 tw:text-ink">
            <p className="tw:rounded-lg tw:bg-sheet tw:px-5 tw:py-4">
              <strong>acme.example</strong>: we owe 3 (Ravi 2, Priya 1, oldest 6 days late) · they owe us 1 · 2
              unanswered asks · <span className="tw:text-bad">1 past 24 business hours</span>
            </p>
            <p className="tw:rounded-lg tw:bg-sheet tw:px-5 tw:py-4">
              <strong>Priya Shah</strong>: 4 open · 1 overdue · 1 client ask past reply time
            </p>
          </div>
        </section>

        <section className="tw:mt-24">
          <SectionIntro title="What Owed can and cannot do" />
          <TrustGrid
            items={[
              {
                icon: 'send',
                title: 'It never sends email',
                body: 'Replies are saved as drafts in your own Gmail. Owed does not ask Google for permission to send.',
              },
              {
                icon: 'database',
                title: 'Client threads only, and no bodies kept',
                body: 'Threads entirely inside your company are skipped. From client threads Owed keeps the one sentence and a summary, never the email, subject or attachments.',
              },
              {
                icon: 'key',
                title: 'Each person decides what managers see',
                body: 'Manager visibility is off until the mailbox owner turns it on, and they can see exactly what their manager sees. Opening the team views is audit-logged.',
              },
              {
                icon: 'guess',
                title: 'A quote for every row, no guessed dates',
                body: 'A row exists only if its sentence appears word for word in the email. Deadlines come from the text, never from a model’s guess.',
              },
              {
                icon: 'training',
                title: 'Not used to train AI models',
                body: 'Email is never used to train models, by us or by the model provider: Owed uses only paid API tiers whose terms forbid it.',
              },
              {
                icon: 'leave',
                title: 'Leave in one click',
                body: 'Disconnecting a mailbox revokes Owed’s Google access and deletes its data. An admin can delete all of the team’s data at any time.',
              },
            ]}
          />
        </section>

        <section className="tw:mx-auto tw:max-w-4xl tw:px-6 tw:pb-28 tw:pt-24">
          <h2 className="tw:font-serif tw:text-[1.8rem] tw:font-semibold tw:tracking-tight tw:text-ink">
            The Google permissions Owed for Teams asks for
          </h2>
          <div className="tw:mt-6 tw:overflow-x-auto">
            <table className="tw:w-full tw:border-separate tw:border-spacing-y-2 tw:text-left">
              <thead>
                <tr className="tw:text-sm tw:text-ink-soft">
                  <th className="tw:px-4 tw:font-semibold">Permission</th>
                  <th className="tw:px-4 tw:font-semibold">What it is used for</th>
                </tr>
              </thead>
              <tbody>
                {SCOPES.map(({ scope, why }) => (
                  <tr key={scope}>
                    <td className="tw:rounded-l-lg tw:bg-sheet tw:px-4 tw:py-3 tw:align-top tw:font-semibold tw:text-ink tw:sm:w-64">
                      {scope}
                    </td>
                    <td className="tw:rounded-r-lg tw:bg-sheet tw:px-4 tw:py-3 tw:leading-7 tw:text-ink-soft">{why}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="tw:mt-6 tw:leading-7 tw:text-ink-soft">
            Owed’s use and transfer of information received from Google APIs adheres to the{' '}
            <a
              className="tw:text-ink tw:underline tw:underline-offset-4"
              href="https://developers.google.com/terms/api-services-user-data-policy"
            >
              Google API Services User Data Policy
            </a>
            , including the Limited Use requirements. Details are in the{' '}
            <Link className="tw:text-ink tw:underline tw:underline-offset-4" href="/privacy">
              privacy policy
            </Link>
            .
          </p>
        </section>
      </main>

      <Footer />
    </Paper>
  );
}
