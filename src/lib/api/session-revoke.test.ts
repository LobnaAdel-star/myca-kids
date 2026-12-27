import assert from 'node:assert/strict';
import { test } from 'node:test';

import { revokeSessionPair } from './session-revoke.ts';

const ok = (body: unknown = { success: true }) => ({ status: 200, body });

test('sign-out revokes with the access token it holds', async () => {
  const seen: Array<{ accessToken: string | null; refreshToken: string }> = [];
  const outcome = await revokeSessionPair(
    { accessToken: 'at-1', refreshToken: 'rt-1' },
    {
      refresh: async () => {
        throw new Error('refresh must not run while the access token is valid');
      },
      logout: async (tokens) => {
        seen.push(tokens);
        return ok();
      },
    },
  );

  assert.deepEqual(seen, [{ accessToken: 'at-1', refreshToken: 'rt-1' }]);
  assert.equal(outcome.revoked, true);
  assert.equal(outcome.reason, 'revoked');
  assert.equal(outcome.presentedToken, true);
});

test('an expired access cookie is rotated first, and the pair rotation returned is revoked', async () => {
  const seen: Array<{ accessToken: string | null; refreshToken: string }> = [];
  const outcome = await revokeSessionPair(
    { accessToken: null, refreshToken: 'rt-old' },
    {
      refresh: async (token) => {
        assert.equal(token, 'rt-old');
        return ok({ success: true, data: { access_token: 'at-new', refresh_token: 'rt-new' } });
      },
      logout: async (tokens) => {
        seen.push(tokens);
        return ok();
      },
    },
  );

  assert.deepEqual(seen, [{ accessToken: 'at-new', refreshToken: 'rt-new' }]);
  assert.equal(outcome.revoked, true);
  assert.equal(outcome.refreshToken, 'rt-new');
});

test('a refused revoke is reported, not claimed as a success', async () => {
  const outcome = await revokeSessionPair(
    { accessToken: 'at-1', refreshToken: 'rt-1' },
    { refresh: async () => ok(), logout: async () => ({ status: 401, body: { success: false } }) },
  );

  assert.equal(outcome.revoked, false);
  assert.equal(outcome.reason, 'refused');
  assert.equal(outcome.presentedToken, true);
});

test('a 401 with no access token says so, so it is not mistaken for a live session we failed to end', async () => {
  const outcome = await revokeSessionPair(
    { accessToken: null, refreshToken: 'rt-1' },
    {
      refresh: async () => ({ status: 401, body: { success: false } }),
      logout: async () => ({ status: 401, body: { success: false } }),
    },
  );

  assert.equal(outcome.revoked, false);
  assert.equal(outcome.reason, 'refused');
  assert.equal(outcome.presentedToken, false);
});

test('an unreachable API is reported as unreachable', async () => {
  const outcome = await revokeSessionPair(
    { accessToken: 'at-1', refreshToken: 'rt-1' },
    { refresh: async () => ok(), logout: async () => ({ status: 0, body: null }) },
  );

  assert.equal(outcome.revoked, false);
  assert.equal(outcome.reason, 'unreachable');
});

test('no refresh cookie means there is nothing to revoke', async () => {
  const outcome = await revokeSessionPair(
    { accessToken: 'at-1', refreshToken: null },
    {
      refresh: async () => ok(),
      logout: async () => {
        throw new Error('logout must not run without a refresh token');
      },
    },
  );

  assert.equal(outcome.reason, 'no-session');
  assert.equal(outcome.presentedToken, false);
});
