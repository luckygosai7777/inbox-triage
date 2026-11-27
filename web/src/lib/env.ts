/**
 * Environment validation.
 *
 * Every secret is read through here so a missing or malformed value fails at
 * boot with a clear message, rather than at 3am inside a request handler. The
 * split between server and public is enforced: anything not prefixed with
 * NEXT_PUBLIC_ is unavailable to the browser bundle, and this module is
 * server-only so importing it from a client component is a build error.
 */
import 'server-only';

import { z } from 'zod';

/**
 * Every value is trimmed on the way in.
 *
 * Pasting into a dashboard field routinely picks up a trailing space or
 * newline, and the failure is silent and confusing: a URL that will not parse,
 * a key the provider rejects as malformed. /api/health reports `hasWhitespace`
 * so it is visible; this makes it harmless.
 */
const trimmed = () => z.string().trim();

const schema = z.object({
  // --- Supabase -----------------------------------------------------------
  // Optional only so demo mode can boot with no Supabase project. Every
  // real code path still fails loudly if they are missing.
  NEXT_PUBLIC_SUPABASE_URL: trimmed().default(''),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: trimmed().default(''),
  // Bypasses Row Level Security. Server-side only, never in a client bundle.
  SUPABASE_SERVICE_ROLE_KEY: trimmed().min(20).optional(),

  // --- Google -------------------------------------------------------------
  GOOGLE_CLIENT_ID: trimmed().default(''),
  GOOGLE_CLIENT_SECRET: trimmed().default(''),
  // Owed for Teams' own OAuth client (its own Cloud project: its own scopes,
  // homepage and verification). Empty falls back to the client above, which is
  // how a Teams-only staging deployment runs.
  TEAMS_GOOGLE_CLIENT_ID: trimmed().default(''),
  TEAMS_GOOGLE_CLIENT_SECRET: trimmed().default(''),

  // --- Claude -------------------------------------------------------------
  ANTHROPIC_API_KEY: trimmed().default(''),
  // Used where judgement matters: commitment extraction and VIP briefs.
  ANTHROPIC_MODEL: trimmed().default('claude-opus-5'),
  // Used for inbox classification, which is high-volume and low-ambiguity.
  // Defaults to the same model; set it to a cheaper one to cut the per-user
  // cost of a sync roughly fivefold. See README -> Unit economics.
  ANTHROPIC_MODEL_FAST: trimmed().default(''),
  LLM_ENABLED: z
    .string()
    .default('true')
    .transform((v) => v.toLowerCase() !== 'false'),

  // --- Gemini ---------------------------------------------------------------
  // Only used once GEMINI_PAID_TIER=true. On the free tier Google uses what it
  // is sent to improve its products and lets human reviewers read it; sending
  // Gmail content there breaks Google's Limited Use rules and our own privacy
  // policy. Enable billing on the key's project first, then set the flag.
  GEMINI_API_KEY: trimmed().default(''),
  GEMINI_PAID_TIER: z
    .string()
    .default('false')
    .transform((v) => v.toLowerCase() === 'true'),
  // Empty on purpose: the model is discovered from the catalogue the key can
  // actually see. A default here is a guess about a remote list that Google
  // changes, and a wrong guess is a 404 with no way for the user to know what
  // to set instead. Set this only to pin one deliberately.
  GEMINI_MODEL: trimmed().default(''),

  // 'auto' prefers Anthropic when its key is present and falls back to Gemini.
  // Set it explicitly to pin one provider regardless of which keys exist.
  AI_PROVIDER: z.enum(['auto', 'anthropic', 'gemini']).default('auto'),

  // --- App ----------------------------------------------------------------
  TOKEN_ENCRYPTION_KEY: trimmed().default(''),
  // Owed for Teams. Off unless set: only the teams Preview (its own staging
  // database) turns it on, so Teams code never touches the production tables.
  TEAMS_ENABLED: z
    .string()
    .default('false')
    .transform((v) => v.toLowerCase() === 'true'),
  DEMO_MODE: z
    .string()
    .default('false')
    .transform((v) => v.toLowerCase() === 'true'),
  APP_URL: z.string().url().default('http://localhost:3000'),

  // LEGAL_ENTITY_NAME, LEGAL_ADDRESS, LEGAL_JURISDICTION and CONTACT_EMAIL are
  // deliberately NOT here. They are read straight from process.env in
  // lib/legal.ts, so that the privacy policy and terms never depend on this
  // schema validating — a public page must render when the backend does not.
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),

  // --- Tuning -------------------------------------------------------------
  GMAIL_SYNC_MAX_RESULTS: z.coerce.number().int().min(1).max(500).default(50),
  SCHEDULE_DAY_START: z.coerce.number().min(0).max(24).default(9),
  SCHEDULE_DAY_END: z.coerce.number().min(0).max(24).default(18),
  SCHEDULE_MIN_GAP_MINUTES: z.coerce.number().int().min(5).default(20),
  SCHEDULE_DEFAULT_BLOCK_MINUTES: z.coerce.number().int().min(5).default(30),
  DORMANT_WINDOW_DAYS: z.coerce.number().int().default(90),
  DORMANT_OPEN_THRESHOLD: z.coerce.number().int().min(0).default(2),
  CAMPAIGN_BATCH_CAP: z.coerce.number().int().min(1).max(100).default(20),
  CAMPAIGN_COOLDOWN_HOURS: z.coerce.number().int().min(1).default(6),
});

type Env = z.infer<typeof schema>;

let cached: Env | null = null;

export function env(): Env {
  if (cached) return cached;
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    const detail = parsed.error.issues
      .map((issue) => `  ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    throw new Error(`Invalid environment configuration:\n${detail}`);
  }
  cached = parsed.data;
  return cached;
}

export const isProduction = () => process.env.NODE_ENV === 'production';
