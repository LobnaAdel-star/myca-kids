import assert from 'node:assert/strict';
import test from 'node:test';
// @ts-expect-error Node's type-strip runner requires the explicit TypeScript extension.
import { fetchRelayIdentity, identifyArgs, parseRelayIdentity, refreshDelayMs, relayDrawnSide } from './identity.ts';

const IDENTITY = {
  userId: '123',
  email: 'sara@example.com',
  name: 'Sara Ali',
  timestamp: 1_796_200_000,
  signature: 'a'.repeat(64),
  accessToken: 'chat-token',
  expiresAt: 1_796_286_400,
};

test('parses the identity the API returns', () => {
  assert.deepEqual(parseRelayIdentity({ ...IDENTITY, extra: true }), IDENTITY);
});

test('rejects a body with a missing or mistyped field', () => {
  assert.equal(parseRelayIdentity(null), null);
  assert.equal(parseRelayIdentity({ success: false, message: 'Not signed in', data: null }), null);
  assert.equal(parseRelayIdentity({ ...IDENTITY, userId: 123 }), null);
  assert.equal(parseRelayIdentity({ ...IDENTITY, expiresAt: '1796286400' }), null);
});

test('maps the token into the shape Relay identify expects', () => {
  assert.deepEqual(identifyArgs(IDENTITY), {
    userId: '123',
    email: 'sara@example.com',
    name: 'Sara Ali',
    timestamp: 1_796_200_000,
    signature: 'a'.repeat(64),
    tokens: { accessToken: 'chat-token' },
    tokensExpiresAt: 1_796_286_400,
  });
});

test('refreshes thirty seconds before the token expires', () => {
  const now = (IDENTITY.expiresAt - 3600) * 1000;
  assert.equal(refreshDelayMs(IDENTITY.expiresAt, now), 3570 * 1000);
});

test('never refreshes sooner than a minute', () => {
  assert.equal(refreshDelayMs(IDENTITY.expiresAt, IDENTITY.expiresAt * 1000), 60_000);
});

test('relayDrawnSide follows the widget rule: position is mirrored for RTL', () => {
  // Live config on the Arabic bootcamp pages before the fix: left + rtl drew it on the right.
  assert.equal(relayDrawnSide({ launcher: { position: 'left' }, dir: 'rtl' }), 'right');
  assert.equal(relayDrawnSide({ launcher: { position: 'right' }, dir: 'rtl' }), 'left');
  assert.equal(relayDrawnSide({ launcher: { position: 'right' }, dir: 'ltr' }), 'right');
  assert.equal(relayDrawnSide({ launcher: { position: 'left' }, dir: 'ltr' }), 'left');
  assert.equal(relayDrawnSide({ launcher: {}, dir: 'rtl' }), null);
  assert.equal(relayDrawnSide({}), null);
});

function stubBrowser(status: number): { calls: () => number; restore: () => void } {
  const store = new Map<string, string>();
  const globals = globalThis as unknown as Record<string, unknown>;
  const before = { fetch: globals.fetch, sessionStorage: globals.sessionStorage };
  let calls = 0;

  globals.sessionStorage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
  };
  globals.fetch = async () => {
    calls++;
    return new Response('{}', { status });
  };

  return {
    calls: () => calls,
    restore: () => {
      globals.fetch = before.fetch;
      globals.sessionStorage = before.sessionStorage;
    },
  };
}

test('a 503 stops the call for ten minutes, because the assistant is simply not configured', async () => {
  const stub = stubBrowser(503);
  try {
    assert.equal(await fetchRelayIdentity(1_000_000), null);
    assert.equal(await fetchRelayIdentity(1_000_000 + 60_000), null);
    assert.equal(stub.calls(), 1);
  } finally {
    stub.restore();
  }
});

test('after ten minutes it asks again, so a deploy that fills the setting is picked up', async () => {
  const stub = stubBrowser(503);
  try {
    await fetchRelayIdentity(1_000_000);
    await fetchRelayIdentity(1_000_000 + 10 * 60_000 + 1);
    assert.equal(stub.calls(), 2);
  } finally {
    stub.restore();
  }
});

test('a successful identity is not remembered as unavailable', async () => {
  const stub = stubBrowser(200);
  try {
    await fetchRelayIdentity();
    await fetchRelayIdentity();
    assert.equal(stub.calls(), 2);
  } finally {
    stub.restore();
  }
});

test('a failure a retry can fix is not remembered', async () => {
  const stub = stubBrowser(500);
  try {
    await fetchRelayIdentity();
    await fetchRelayIdentity();
    assert.equal(stub.calls(), 2);
  } finally {
    stub.restore();
  }
});
