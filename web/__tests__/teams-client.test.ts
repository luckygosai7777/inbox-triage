import { afterEach, describe, expect, it, vi } from 'vitest';

// env() caches, so each case loads a fresh module graph with its own environment.
async function credentials(vars: Record<string, string>, teams: boolean) {
  vi.resetModules();
  for (const [k, v] of Object.entries(vars)) vi.stubEnv(k, v);
  const { clientCredentials } = await import('@/lib/oauth');
  return clientCredentials(teams);
}

const base = { GOOGLE_CLIENT_ID: 'personal.apps.googleusercontent.com', GOOGLE_CLIENT_SECRET: 'GOCSPX-personal' };
const teams = { TEAMS_GOOGLE_CLIENT_ID: 'teams.apps.googleusercontent.com', TEAMS_GOOGLE_CLIENT_SECRET: 'GOCSPX-teams' };

afterEach(() => vi.unstubAllEnvs());

describe('clientCredentials', () => {
  it('gives Teams its own client when configured, and leaves personal sign-in alone', async () => {
    expect((await credentials({ ...base, ...teams }, true)).id).toBe(teams.TEAMS_GOOGLE_CLIENT_ID);
    expect((await credentials({ ...base, ...teams }, false)).id).toBe(base.GOOGLE_CLIENT_ID);
  });

  it('falls back to the shared client (a Teams-only staging deployment)', async () => {
    expect(await credentials({ ...base, TEAMS_GOOGLE_CLIENT_ID: '', TEAMS_GOOGLE_CLIENT_SECRET: '' }, true)).toEqual({
      id: base.GOOGLE_CLIENT_ID,
      secret: base.GOOGLE_CLIENT_SECRET,
    });
  });

  it('never pairs a Teams id with the personal secret', async () => {
    const half = await credentials({ ...base, TEAMS_GOOGLE_CLIENT_ID: teams.TEAMS_GOOGLE_CLIENT_ID, TEAMS_GOOGLE_CLIENT_SECRET: '' }, true);
    expect(half).toEqual({ id: base.GOOGLE_CLIENT_ID, secret: base.GOOGLE_CLIENT_SECRET });
  });
});
