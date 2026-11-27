/**
 * Scoring for the extraction eval (eval/README.md). Pure, so it is unit-tested
 * in __tests__/eval-score.test.ts like any other code.
 *
 * A predicted row counts as correct when its sentence matches a labelled one
 * (same sentence, allowing trimming and punctuation) AND the direction agrees.
 * Precision is what the brief cares about most: a false "Ravi promised X"
 * shown to a manager costs more trust than a missed row.
 */
export type Direction = 'we_owe' | 'they_owe' | 'unanswered_ask';
export type Labelled = { direction: Direction; quote: string; deadline?: string | null };
export type Predicted = { direction: Direction; quote: string; deadline: string | null };

const DIRECTIONS: Direction[] = ['we_owe', 'they_owe', 'unanswered_ask'];

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[^\p{L}\p{N}' ]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/** The same sentence, give or take punctuation, trimming or a clause. */
export function sameSentence(a: string, b: string): boolean {
  const x = norm(a);
  const y = norm(b);
  if (!x || !y) return false;
  if (x.includes(y) || y.includes(x)) return true;
  const A = new Set(x.split(' '));
  const B = new Set(y.split(' '));
  const shared = [...A].filter((w) => B.has(w)).length;
  return shared / new Set([...A, ...B]).size >= 0.6;
}

type Counts = { tp: number; fp: number; fn: number };
export type Score = Counts & {
  perDirection: Record<Direction, Counts>;
  /** Of predictions whose sentence was labelled at all, how many had the right direction. */
  direction: { right: number; wrong: number };
  /** Deadlines set where the label says the text gives none: the "never invent" rule. */
  inventedDeadlines: number;
  /** Labelled deadlines the extractor left empty. */
  missedDeadlines: number;
};

const empty = (): Score => ({
  tp: 0,
  fp: 0,
  fn: 0,
  perDirection: Object.fromEntries(DIRECTIONS.map((d) => [d, { tp: 0, fp: 0, fn: 0 }])) as Record<Direction, Counts>,
  direction: { right: 0, wrong: 0 },
  inventedDeadlines: 0,
  missedDeadlines: 0,
});

export function scoreCase(labelled: Labelled[], predicted: Predicted[]): Score {
  const s = empty();
  const used = new Set<number>();
  for (const p of predicted) {
    const anyLabel = labelled.find((l) => sameSentence(l.quote, p.quote));
    if (anyLabel) s.direction[anyLabel.direction === p.direction ? 'right' : 'wrong']++;

    const i = labelled.findIndex((l, j) => !used.has(j) && l.direction === p.direction && sameSentence(l.quote, p.quote));
    if (i < 0) {
      s.fp++;
      s.perDirection[p.direction].fp++;
      continue;
    }
    used.add(i);
    s.tp++;
    s.perDirection[p.direction].tp++;
    const label = labelled[i];
    if (label.deadline === null && p.deadline) s.inventedDeadlines++;
    if (label.deadline && !p.deadline) s.missedDeadlines++;
  }
  labelled.forEach((l, j) => {
    if (used.has(j)) return;
    s.fn++;
    s.perDirection[l.direction].fn++;
  });
  return s;
}

export function addScores(a: Score, b: Score): Score {
  const sum = (x: Counts, y: Counts): Counts => ({ tp: x.tp + y.tp, fp: x.fp + y.fp, fn: x.fn + y.fn });
  return {
    ...sum(a, b),
    perDirection: Object.fromEntries(DIRECTIONS.map((d) => [d, sum(a.perDirection[d], b.perDirection[d])])) as Record<
      Direction,
      Counts
    >,
    direction: { right: a.direction.right + b.direction.right, wrong: a.direction.wrong + b.direction.wrong },
    inventedDeadlines: a.inventedDeadlines + b.inventedDeadlines,
    missedDeadlines: a.missedDeadlines + b.missedDeadlines,
  };
}

export const precision = (c: Counts) => (c.tp + c.fp ? c.tp / (c.tp + c.fp) : null);
export const recall = (c: Counts) => (c.tp + c.fn ? c.tp / (c.tp + c.fn) : null);
export const totalScore = (scores: Score[]) => scores.reduce(addScores, empty());
