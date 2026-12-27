import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { registerHooks } from 'node:module';
import test from 'node:test';

function tsTarget(base) {
  if (existsSync(`${base.pathname}.ts`)) return `${base.href}.ts`;
  if (existsSync(`${base.pathname}/index.ts`)) return `${base.href}/index.ts`;
  return base.href;
}

const hooks = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('.') && !/\.(ts|mjs|js|json)$/.test(specifier)) {
      return nextResolve(tsTarget(new URL(specifier, context.parentURL)), context);
    }
    return nextResolve(specifier, context);
  },
});
const { rotateSession } = await import('./rotate.ts');
hooks.deregister();

const PAIR = {
  data: { access_token: 'new-access', refresh_token: 'new-refresh', expires_in: 900 },
};

function answer(status, body = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

test('a refresh the API accepts rotates the session', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => answer(200, PAIR));

  assert.deepEqual(await rotateSession('rotates'), {
    outcome: 'rotated',
    session: { accessToken: 'new-access', refreshToken: 'new-refresh', expiresIn: 900 },
  });
});

test('a refresh the API rejects means the session is really gone', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => answer(401, { message: 'Unauthenticated' }));

  assert.deepEqual(await rotateSession('rejected'), { outcome: 'rejected' });
});

test('a 5xx while refreshing says nothing about the session', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => answer(503, {}));

  assert.deepEqual(await rotateSession('server-error'), { outcome: 'unreachable' });
});

test('a network failure while refreshing says nothing about the session', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => {
    throw new TypeError('fetch failed');
  });

  assert.deepEqual(await rotateSession('offline'), { outcome: 'unreachable' });
});

test('an unreachable API is not remembered, so the next request tries again', async (t) => {
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async () => {
    calls += 1;
    return calls === 1 ? answer(503, {}) : answer(200, PAIR);
  });

  assert.equal((await rotateSession('recovers')).outcome, 'unreachable');
  assert.equal((await rotateSession('recovers')).outcome, 'rotated');
  assert.equal(calls, 2);
});

test('a rejected refresh is remembered, so concurrent callers do not hammer the API', async (t) => {
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async () => {
    calls += 1;
    return answer(401, {});
  });

  await rotateSession('rejected-twice');
  await rotateSession('rejected-twice');

  assert.equal(calls, 1);
});
