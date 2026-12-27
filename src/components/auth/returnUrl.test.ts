import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
// @ts-expect-error Node's type-strip runner requires the explicit TypeScript extension.
import {
  DEFAULT_RETURN_URL,
  landsOnAdmin,
  recallReturnUrl,
  rememberReturnUrl,
  sanitizeReturnUrl,
  withReturnUrl,
} from './returnUrl.ts';

const LANDING = '/bootcamps/x#register';
const store = new Map<string, string>();

beforeEach(() => {
  store.clear();
  Object.assign(globalThis, {
    window: {
      localStorage: {
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, value: string) => void store.set(key, value),
        removeItem: (key: string) => void store.delete(key),
      },
    },
  });
});

test('withReturnUrl encodes the fragment and respects an existing query', () => {
  assert.equal(withReturnUrl('/login', LANDING), '/login?returnUrl=%2Fbootcamps%2Fx%23register');
  assert.equal(withReturnUrl('/login?notice=registered', LANDING), '/login?notice=registered&returnUrl=%2Fbootcamps%2Fx%23register');
  assert.equal(withReturnUrl('/login', DEFAULT_RETURN_URL), '/login');
});

test('sanitizeReturnUrl keeps site paths and rejects anything a browser could send off-site', () => {
  assert.equal(sanitizeReturnUrl(LANDING), LANDING);
  assert.equal(sanitizeReturnUrl('/checkout?step=2'), '/checkout?step=2');
  for (const target of ['//evil.example', '/\\evil.example', '/\t/evil.example', '/\n/evil.example', '/\r\\evil.example', 'https://evil.example', 'evil.example', '', null, undefined]) {
    assert.equal(sanitizeReturnUrl(target), DEFAULT_RETURN_URL);
  }
});

test('a remembered return URL is recalled once, for the same email only', () => {
  rememberReturnUrl(' User@Example.com ', LANDING);
  assert.equal(recallReturnUrl('other@example.com'), DEFAULT_RETURN_URL);
  assert.equal(recallReturnUrl('user@example.com'), LANDING);
  assert.equal(recallReturnUrl('user@example.com'), DEFAULT_RETURN_URL);
});

test('an off-site, expired or corrupt stored value falls back to the default and is cleared', () => {
  const savedAt = Date.now();
  for (const raw of [
    JSON.stringify({ email: 'a@b.c', returnUrl: '//evil.example', savedAt }),
    JSON.stringify({ email: 'a@b.c', returnUrl: LANDING, savedAt: savedAt - 8 * 24 * 60 * 60 * 1000 }),
    JSON.stringify({ email: 'a@b.c', returnUrl: LANDING }),
    '{not json',
  ]) {
    store.set('auth:pending-return-url', raw);
    assert.equal(recallReturnUrl('a@b.c'), DEFAULT_RETURN_URL);
    assert.equal(store.size, 0);
  }
});

test('storage failures never break the flow', () => {
  Object.assign(globalThis, { window: {} });
  rememberReturnUrl('a@b.c', LANDING);
  assert.equal(recallReturnUrl('a@b.c'), DEFAULT_RETURN_URL);
});

test('an admin who came in from the plain sign-in page goes to the dashboard', () => {
  assert.equal(landsOnAdmin({ user: { isAdmin: true } }, DEFAULT_RETURN_URL), true);
});

test('a return URL of their own wins over the dashboard redirect', () => {
  assert.equal(landsOnAdmin({ user: { isAdmin: true } }, '/learn/ccna-course'), false);
});

test('a student is never sent to the dashboard, and a missing session is not an admin', () => {
  assert.equal(landsOnAdmin({ user: { isAdmin: false } }, DEFAULT_RETURN_URL), false);
  assert.equal(landsOnAdmin(null, DEFAULT_RETURN_URL), false);
  assert.equal(landsOnAdmin({}, DEFAULT_RETURN_URL), false);
});
