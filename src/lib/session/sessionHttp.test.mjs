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
    if (specifier.startsWith('@/')) {
      return nextResolve(tsTarget(new URL(`../../${specifier.slice(2)}`, import.meta.url)), context);
    }
    if (specifier.startsWith('.') && !/\.(ts|mjs|js|json)$/.test(specifier)) {
      return nextResolve(tsTarget(new URL(specifier, context.parentURL)), context);
    }
    return nextResolve(specifier, context);
  },
});
const { sessionHttp } = await import('./sessionHttp.ts');
const { isApiError } = await import('../api/problem.ts');
hooks.deregister();

function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

function sessionEnded() {
  return json(401, { success: false, message: 'Session ended', data: { code: 'app_session_expired' } });
}

test('a network failure is retried once and keeps the session', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => {
    throw new TypeError('fetch failed');
  });

  await assert.rejects(sessionHttp('GET', '/courses'), (error) => {
    assert.ok(isApiError(error));
    assert.equal(error.code, 'app_bad_gateway');
    assert.equal(error.userMessage, 'تعذّر الوصول إلى الخادم. يرجى المحاولة لاحقاً.');
    return true;
  });
  assert.equal(fetch.mock.callCount(), 2);
});

test('a network failure followed by an answer continues', async (t) => {
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async () => {
    calls += 1;
    if (calls === 1) throw new TypeError('fetch failed');
    return json(200, { data: [{ id: 7 }] });
  });

  assert.deepEqual(await sessionHttp('GET', '/courses'), { data: [{ id: 7 }] });
});

test('a 5xx is retried once and ends as the connection problem', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => json(500, { message: 'boom' }));

  await assert.rejects(sessionHttp('GET', '/courses'), (error) => {
    assert.ok(isApiError(error));
    assert.equal(error.status, 502);
    assert.equal(error.code, 'app_bad_gateway');
    return true;
  });
  assert.equal(fetch.mock.callCount(), 2);
});

test('a 5xx followed by an answer continues', async (t) => {
  let calls = 0;
  t.mock.method(globalThis, 'fetch', async () => {
    calls += 1;
    return calls === 1 ? json(503, {}) : json(200, { data: 'ok' });
  });

  assert.deepEqual(await sessionHttp('GET', '/courses'), { data: 'ok' });
});

test('an ended session is not retried and not reported as a connection problem', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => sessionEnded());

  await assert.rejects(sessionHttp('GET', '/courses'), (error) => {
    assert.ok(isApiError(error));
    assert.equal(error.code, 'app_session_expired');
    assert.equal(error.isSessionEnded, true);
    return true;
  });
  assert.equal(fetch.mock.callCount(), 1);
});

test('a write is never retried, because a second attempt could land twice', async (t) => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => {
    throw new TypeError('fetch failed');
  });

  await assert.rejects(sessionHttp('POST', '/orders', { body: {} }));
  assert.equal(fetch.mock.callCount(), 1);
});
