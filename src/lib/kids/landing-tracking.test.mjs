import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import path from 'node:path';
import test from 'node:test';
import { pathToFileURL } from 'node:url';

const SRC_ROOT = path.resolve(import.meta.dirname, '../..');

const hooks = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('@/')) {
      const target = path.join(SRC_ROOT, specifier.slice(2));
      const withExt = /\.(ts|mjs|js|json)$/.test(target) ? target : `${target}.ts`;
      return nextResolve(pathToFileURL(withExt).href, context);
    }
    if (specifier.startsWith('.') && !/\.(ts|mjs|js|json)$/.test(specifier)) {
      return nextResolve(`${new URL(specifier, context.parentURL).href}.ts`, context);
    }
    return nextResolve(specifier, context);
  },
});

const { createRegistrationEventId, trackLandingRegistrationSuccess } = await import(
  './landing-tracking.ts'
);

hooks.deregister();

function installMockBrowser() {
  const storage = new Map();
  const dataLayer = [];
  const fbqCalls = [];

  const mockWindow = {
    dataLayer,
    fbq: (...args) => fbqCalls.push(args),
    localStorage: {
      getItem: (key) => (storage.has(key) ? storage.get(key) : null),
      setItem: (key, value) => storage.set(key, value),
      removeItem: (key) => storage.delete(key),
    },
  };

  const prevWindow = globalThis.window;
  const prevGtm = process.env.NEXT_PUBLIC_GTM_ID;
  const prevPixel = process.env.NEXT_PUBLIC_META_PIXEL_ID;

  globalThis.window = mockWindow;
  process.env.NEXT_PUBLIC_GTM_ID = 'GTM-TEST1234';
  process.env.NEXT_PUBLIC_META_PIXEL_ID = '853883041024764';

  return {
    dataLayer,
    fbqCalls,
    restore() {
      globalThis.window = prevWindow;
      if (prevGtm === undefined) delete process.env.NEXT_PUBLIC_GTM_ID;
      else process.env.NEXT_PUBLIC_GTM_ID = prevGtm;
      if (prevPixel === undefined) delete process.env.NEXT_PUBLIC_META_PIXEL_ID;
      else process.env.NEXT_PUBLIC_META_PIXEL_ID = prevPixel;
    },
  };
}

test('trackLandingRegistrationSuccess pushes GTM and Meta events once per event id', () => {
  const env = installMockBrowser();
  try {
    const first = trackLandingRegistrationSuccess({
      id: 'reg-test-101',
      courseSlug: 'telecom-kids',
      courseName: 'هندسة الاتصالات للأطفال',
    });
    assert.equal(first, true);
    assert.equal(env.dataLayer.length, 1);
    assert.deepEqual(env.dataLayer[0], {
      event: 'registration_success',
      event_id: 'reg-test-101',
      content_ids: ['telecom-kids'],
      content_name: 'هندسة الاتصالات للأطفال',
      value: 0,
      currency: 'USD',
    });
    assert.equal(env.fbqCalls.length, 1);
    assert.deepEqual(env.fbqCalls[0], [
      'track',
      'CompleteRegistration',
      {
        content_ids: ['telecom-kids'],
        content_name: 'هندسة الاتصالات للأطفال',
        value: 0,
        currency: 'USD',
      },
      { eventID: 'reg-test-101' },
    ]);

    const duplicate = trackLandingRegistrationSuccess({
      id: 'reg-test-101',
      courseSlug: 'telecom-kids',
      courseName: 'هندسة الاتصالات للأطفال',
    });
    assert.equal(duplicate, false);
    assert.equal(env.dataLayer.length, 1);
    assert.equal(env.fbqCalls.length, 1);
  } finally {
    env.restore();
  }
});

test('trackLandingRegistrationSuccess ignores incomplete event payloads', () => {
  const env = installMockBrowser();
  try {
    assert.equal(
      trackLandingRegistrationSuccess({ id: '   ', courseSlug: 'telecom-kids', courseName: 'كورس' }),
      false,
    );
    assert.equal(
      trackLandingRegistrationSuccess({ id: 'reg-202', courseSlug: '', courseName: 'كورس' }),
      false,
    );
    assert.equal(env.dataLayer.length, 0);
    assert.equal(env.fbqCalls.length, 0);
  } finally {
    env.restore();
  }
});

test('createRegistrationEventId returns unique non-empty ids', () => {
  const a = createRegistrationEventId();
  const b = createRegistrationEventId();
  assert.ok(a.length > 0);
  assert.notEqual(a, b);
});
