import { describe, expect, it } from 'vitest';

import { authUrl, forcedConsent, GOOGLE_SCOPES, isTeamsState, newAttempt, readAttempt, TEAMS_SCOPES } from '@/lib/oauth';
import { hostedDomain, tokenAction } from '@/lib/teams/connect';

const jwt = (payload: object) =>
  `header.${Buffer.from(JSON.stringify(payload)).toString('base64url')}.signature`;

describe('hostedDomain', () => {
  it('reads the Workspace domain Google vouches for', () => {
    expect(hostedDomain(jwt({ email: 'lucky@getowed.online', hd: 'GetOwed.online' }))).toBe('getowed.online');
  });

  it('is empty for a consumer account or a malformed token', () => {
    expect(hostedDomain(jwt({ email: 'someone@gmail.com' }))).toBe('');
    expect(hostedDomain('not-a-jwt')).toBe('');
  });
});

describe('the Teams sign-in flow', () => {
  it('marks its state, and the mark survives the cookie check', () => {
    const teams = newAttempt(true);
    expect(isTeamsState(teams.state)).toBe(true);
    expect(readAttempt(teams.cookie, teams.state)).toBe(teams.verifier);
    expect(isTeamsState(newAttempt().state)).toBe(false);
    expect(isTeamsState(null)).toBe(false);
  });

  it('asks for read + compose only: never send, never modify, no calendar', () => {
    const scope = new URL(authUrl('c', 'https://x.test', 's', 'v', TEAMS_SCOPES)).searchParams.get('scope')!;
    expect(scope).toContain('gmail.readonly');
    expect(scope).toContain('gmail.compose');
    expect(scope).not.toMatch(/gmail\.send|gmail\.modify|calendar|mail\.google\.com/);
  });

  it('leaves the personal flow on its own scopes', () => {
    const scope = new URL(authUrl('c', 'https://x.test', 's', 'v')).searchParams.get('scope');
    expect(scope).toBe(GOOGLE_SCOPES.join(' '));
  });
});

describe('consent only when needed (admin-installed apps should not re-ask)', () => {
  it('marks a forced-consent attempt, which is still a Teams attempt', () => {
    const forced = newAttempt(true, true);
    expect(isTeamsState(forced.state)).toBe(true);
    expect(forcedConsent(forced.state)).toBe(true);
    expect(forcedConsent(newAttempt(true).state)).toBe(false);
    expect(readAttempt(forced.cookie, forced.state)).toBe(forced.verifier);
  });

  it('puts the chosen prompt in the URL; the personal flow keeps consent', () => {
    const teams = new URL(authUrl('c', 'https://x.test', 's', 'v', TEAMS_SCOPES, 'select_account'));
    expect(teams.searchParams.get('prompt')).toBe('select_account');
    expect(teams.searchParams.get('access_type')).toBe('offline');
    expect(new URL(authUrl('c', 'https://x.test', 's', 'v')).searchParams.get('prompt')).toBe('consent');
  });

  it('stores a new token, keeps a stored one, asks once, then gives up', () => {
    expect(tokenAction(true, false, false)).toBe('store');
    expect(tokenAction(true, true, true)).toBe('store');
    expect(tokenAction(false, true, false)).toBe('keep');
    expect(tokenAction(false, false, false)).toBe('ask_consent');
    expect(tokenAction(false, false, true)).toBe('fail');
  });
});
