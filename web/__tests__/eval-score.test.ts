import { describe, expect, it } from 'vitest';

import { precision, recall, sameSentence, scoreCase, totalScore } from '../eval/score';

describe('sameSentence', () => {
  it('ignores punctuation, case and curly quotes', () => {
    expect(sameSentence('I’ll send the deck by Friday.', "i'll send the deck by friday")).toBe(true);
  });
  it('accepts a quote trimmed to a clause', () => {
    expect(sameSentence('Thanks! I will send the deck by Friday, promise.', 'I will send the deck by Friday')).toBe(true);
  });
  it('rejects a different sentence', () => {
    expect(sameSentence('I will send the deck by Friday', 'Could you confirm the invoice amount?')).toBe(false);
  });
});

describe('scoreCase', () => {
  const labels = [
    { direction: 'we_owe' as const, quote: 'I will send the deck by Friday', deadline: '2026-11-06' },
    { direction: 'unanswered_ask' as const, quote: 'Could you confirm the invoice amount?', deadline: null },
  ];

  it('counts a right sentence with the right direction as a hit', () => {
    const s = scoreCase(labels, [{ direction: 'we_owe', quote: 'I will send the deck by Friday.', deadline: '2026-11-06T18:29:00Z' }]);
    expect([s.tp, s.fp, s.fn]).toEqual([1, 0, 1]);
    expect(s.direction).toEqual({ right: 1, wrong: 0 });
  });

  it('counts a right sentence with the wrong direction as both a false positive and a miss', () => {
    const s = scoreCase(labels, [{ direction: 'they_owe', quote: 'I will send the deck by Friday', deadline: null }]);
    expect([s.tp, s.fp, s.fn]).toEqual([0, 1, 2]);
    expect(s.direction).toEqual({ right: 0, wrong: 1 });
  });

  it('flags an invented deadline and a missed one', () => {
    const s = scoreCase(labels, [
      { direction: 'we_owe', quote: 'I will send the deck by Friday', deadline: null },
      { direction: 'unanswered_ask', quote: 'Could you confirm the invoice amount?', deadline: '2026-11-07T00:00:00Z' },
    ]);
    expect(s.missedDeadlines).toBe(1);
    expect(s.inventedDeadlines).toBe(1);
  });

  it('adds up and computes precision and recall', () => {
    const total = totalScore([
      scoreCase(labels, [{ direction: 'we_owe', quote: 'I will send the deck by Friday', deadline: '2026-11-06' }]),
      scoreCase([], [{ direction: 'we_owe', quote: 'I will be in touch', deadline: null }]),
    ]);
    expect(precision(total)).toBe(0.5);
    expect(recall(total)).toBe(0.5);
    expect(total.perDirection.we_owe).toEqual({ tp: 1, fp: 1, fn: 0 });
    expect(precision({ tp: 0, fp: 0, fn: 0 })).toBeNull();
  });
});
