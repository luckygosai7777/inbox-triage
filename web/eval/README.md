# Extraction eval

Measures how well Owed for Teams turns email into rows, before pilots see it. Precision matters most:
a wrong "Ravi promised X" in front of a manager costs more trust than a missed row.

## 1. Build a labelled set (from your own mail, anonymised)

Put it in `eval/data/`, which is git-ignored. **Never commit real mail**, not even anonymised mail.

One JSON object per line (see `sample.jsonl` for the format):

| field | meaning |
|---|---|
| `id` | anything unique |
| `org_domains` | your side's domains, e.g. `["studio.example"]` |
| `from`, `from_name`, `to`, `cc` | addresses as they appeared, anonymised consistently |
| `sent_at` | ISO time with offset; "by Friday" resolves from this |
| `sender_kind` | `person` (default) or `automated`; `list_mail: true` for newsletters |
| `body` | the message text (quoted history may stay; the extractor strips it) |
| `expected` | every row a careful human would want: `{direction, quote, deadline}` |

- `direction`:
  - `we_owe`: our side promised something.
  - `they_owe`: the client promised something.
  - `unanswered_ask`: the client asked us for something.
- `quote`: the sentence it comes from, copied from `body`.
- `deadline`: the date the text states, as `YYYY-MM-DD`, or `null` when it states none. A `null`
  label is what catches invented deadlines.

**Anonymise before saving:** replace people's names, company names, domains, amounts and anything
identifying with stand-ins, consistently across one thread. Keep the wording of the promise
sentences intact, because the wording is what's being tested.

**What to include:** aim for 100 to 200 messages, including the hard ones:
- courtesies that sound like promises ("I'll be in touch");
- internal-only threads and newsletters (expected `[]`);
- asks phrased as instructions ("send me the file");
- the client promising, not you;
- relative dates ("by Friday", "end of next week").

## 2. Run it

```
cd web
EVAL_DATA=eval/data/mine.jsonl npm run eval
```

- **Provider:** whatever the environment selects (`lib/llm.ts`). Set `ANTHROPIC_API_KEY` to
  measure the model; leave it unset to measure the pattern-matching fallback. Running with a key
  costs money: roughly $0.0003 per message on Claude Haiku 5.5, or $0.006 on Sonnet 5.5.
- **Results:** printed as a table, and saved in full, including every false positive and miss with
  the predicted rows, to `eval/results/` (git-ignored).

## 3. Read the numbers

- **Precision / recall:** overall and per direction. A prediction counts only when the sentence
  matches **and** the direction is right.
- **Direction right on N of M:** of the predicted sentences that were labelled at all, how many got
  the right direction.
- **Invented deadlines:** should be 0. Only the local date parser may set one.
- Then open the saved report's `misses`. Each false positive is a row a manager would see.

**Suggested bar before pilots:** precision of 90% or higher overall and on `we_owe`, with 0 invented
deadlines. Recall can trail.
