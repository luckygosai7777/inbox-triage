/**
 * Runs the Teams extractor (the same rowsFromMessage + extractCommitments that
 * sync uses) over a labelled set and reports precision and recall.
 *
 *   EVAL_DATA=eval/data/mine.jsonl npm run eval
 *
 * Without EVAL_DATA it runs eval/sample.jsonl (synthetic, format only).
 * The provider is whatever the environment selects (lib/llm.ts): set
 * ANTHROPIC_API_KEY to measure the model, leave it unset to measure the
 * pattern-matching fallback. Results go to eval/results/ (git-ignored).
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

import { expect, test } from 'vitest';

import { activeProvider, extractCommitments } from '@/lib/llm';
import type { SenderKind } from '@/lib/parsing';
import { rowsFromMessage } from '@/lib/teams/extract';

import { precision, recall, scoreCase, totalScore, type Labelled } from './score';

type Case = {
  id: string;
  org_domains: string[];
  from: string;
  from_name?: string;
  to: string[];
  cc?: string[];
  sent_at: string;
  sender_kind?: SenderKind;
  list_mail?: boolean;
  body: string;
  expected: Labelled[];
};

const pct = (v: number | null) => (v === null ? '—' : `${(v * 100).toFixed(1)}%`);

test('extraction eval', async () => {
  const file = process.env.EVAL_DATA || 'eval/sample.jsonl';
  const cases: Case[] = readFileSync(file, 'utf8')
    .split(/\r?\n/)
    .filter((line) => line.trim() && !line.trim().startsWith('//'))
    .map((line) => JSON.parse(line));
  expect(cases.length).toBeGreaterThan(0);

  const perCase = [];
  for (const c of cases) {
    const rows = await rowsFromMessage(
      {
        fromEmail: c.from.toLowerCase(),
        fromName: c.from_name ?? '',
        toEmails: c.to.map((a) => a.toLowerCase()),
        ccEmails: (c.cc ?? []).map((a) => a.toLowerCase()),
        sentAt: new Date(c.sent_at),
        body: c.body,
        senderKind: c.sender_kind ?? 'person',
        isListMail: Boolean(c.list_mail),
      },
      c.org_domains,
      extractCommitments,
    );
    const predicted = rows.map((r) => ({ direction: r.direction, quote: r.sourceQuote, deadline: r.deadline?.toISOString() ?? null }));
    perCase.push({ id: c.id, score: scoreCase(c.expected, predicted), predicted, expected: c.expected });
  }

  const total = totalScore(perCase.map((p) => p.score));
  const report = {
    file,
    provider: activeProvider(),
    at: new Date().toISOString(),
    cases: cases.length,
    overall: { precision: precision(total), recall: recall(total), ...total },
    // The cases to read first: every false positive is a row someone would see.
    misses: perCase.filter((p) => p.score.fp || p.score.fn),
  };

  console.log(`\nExtraction eval: ${cases.length} cases from ${file}, provider: ${report.provider}`);
  console.table({
    overall: { precision: pct(precision(total)), recall: pct(recall(total)), tp: total.tp, fp: total.fp, fn: total.fn },
    ...Object.fromEntries(
      Object.entries(total.perDirection).map(([d, c]) => [d, { precision: pct(precision(c)), recall: pct(recall(c)), ...c }]),
    ),
  });
  const labelled = total.direction.right + total.direction.wrong;
  console.log(
    `Direction right on ${total.direction.right} of ${labelled} labelled sentences. ` +
      `Invented deadlines: ${total.inventedDeadlines}. Missed deadlines: ${total.missedDeadlines}.`,
  );

  mkdirSync('eval/results', { recursive: true });
  const out = `eval/results/${report.at.replace(/[:.]/g, '-')}.json`;
  writeFileSync(out, JSON.stringify(report, null, 2));
  console.log(`Full report (with every miss): ${out}`);
});
