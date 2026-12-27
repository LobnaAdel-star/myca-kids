import assert from 'node:assert/strict';
import test from 'node:test';
// @ts-expect-error Node's type-strip runner requires the explicit TypeScript extension.
import { beginPopupFreeJourney, insidePopupFreeJourney, isJourneyStep, POPUP_FREE_JOURNEY_KEY, POPUP_FREE_JOURNEY_TTL_MS, popupBlocked } from './journey.ts';

function memoryStore() {
  const map = new Map<string, string>();
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => void map.set(key, value),
    removeItem: (key: string) => void map.delete(key),
  };
}

const SLUG = 'integrated-telecommunications-engineering';
const T0 = 1_800_000_000_000;
const HOUR = 3_600_000;

test('every step from the registration form to the payment result belongs to the journey', () => {
  for (const path of ['/cart', '/checkout', '/checkout/return', '/checkout/success', '/checkout/thank-you', '/checkout/cancel', '/login', '/register', '/verify-email', '/forgot-password', '/reset-password']) {
    assert.equal(isJourneyStep(path), true, path);
  }
  for (const path of ['/kids/login', '/kids/register', '/kids/verify-email', '/kids/forgot-password', '/kids/reset-password', '/kids/enroll/integrated-telecommunications-engineering']) {
    assert.equal(isJourneyStep(path), true, path);
  }
  for (const path of ['/', '/courses', '/courses/checkout-basics', '/bootcamps', '/verify', '/registered', '/cartography', '/profile', '/kids', '/kids/courses', '/kids/contact']) {
    assert.equal(isJourneyStep(path), false, path);
  }
});

test('without a journey begun on the bootcamp page, checkout keeps its popups', () => {
  assert.equal(insidePopupFreeJourney(memoryStore(), '/checkout', T0), false);
  assert.equal(insidePopupFreeJourney(null, '/checkout', T0), false);
});

test('a journey begun on the bootcamp page holds through login, email verification, checkout, payment and reloads', () => {
  const store = memoryStore();
  beginPopupFreeJourney(store, SLUG, T0);
  for (const path of ['/checkout', '/login', '/register', '/verify-email', '/checkout', '/cart', '/checkout/return', '/checkout/success']) {
    assert.equal(insidePopupFreeJourney(store, path, T0 + HOUR), true, path);
  }
  assert.deepEqual(JSON.parse(store.getItem(POPUP_FREE_JOURNEY_KEY) ?? ''), { bootcamp: SLUG, startedAt: T0 });
});

test('the journey expires after its time to live and stops suppressing', () => {
  const store = memoryStore();
  beginPopupFreeJourney(store, SLUG, T0);
  assert.equal(insidePopupFreeJourney(store, '/verify-email', T0 + POPUP_FREE_JOURNEY_TTL_MS - 1), true);
  assert.equal(insidePopupFreeJourney(store, '/verify-email', T0 + POPUP_FREE_JOURNEY_TTL_MS), false);
  assert.equal(store.getItem(POPUP_FREE_JOURNEY_KEY), null);
});

test('a journey stamped in the future is not trusted', () => {
  const store = memoryStore();
  beginPopupFreeJourney(store, SLUG, T0 + HOUR);
  assert.equal(insidePopupFreeJourney(store, '/checkout', T0), false);
});

test('leaving to any other page ends the journey, so a later course purchase shows popups', () => {
  const store = memoryStore();
  beginPopupFreeJourney(store, SLUG, T0);
  assert.equal(insidePopupFreeJourney(store, '/courses', T0), false);
  assert.equal(store.getItem(POPUP_FREE_JOURNEY_KEY), null);
  assert.equal(insidePopupFreeJourney(store, '/checkout', T0), false);
});

test('a malformed stored value is discarded, never trusted', () => {
  for (const raw of ['yes', '{}', JSON.stringify({ bootcamp: '', startedAt: T0 }), JSON.stringify({ bootcamp: SLUG, startedAt: 'now' })]) {
    const store = memoryStore();
    store.setItem(POPUP_FREE_JOURNEY_KEY, raw);
    assert.equal(insidePopupFreeJourney(store, '/checkout', T0), false, raw);
    assert.equal(store.getItem(POPUP_FREE_JOURNEY_KEY), null, raw);
  }
});

test('a storage that throws never blocks popups elsewhere nor breaks the page', () => {
  const broken = { getItem: () => { throw new Error('denied'); }, setItem: () => { throw new Error('denied'); }, removeItem: () => { throw new Error('denied'); } };
  assert.doesNotThrow(() => beginPopupFreeJourney(broken, SLUG, T0));
  assert.equal(insidePopupFreeJourney(broken, '/checkout', T0), false);
});

test('no popup opens on the sign-in, registration, cart or checkout step even without a journey', () => {
  for (const path of ['/login', '/register', '/cart', '/checkout', '/reset-password', '/kids/login', '/kids/register', '/kids/reset-password']) {
    assert.equal(popupBlocked(null, path, T0), true, path);
  }
});

test('an ordinary page still allows a popup', () => {
  assert.equal(popupBlocked(null, '/courses/ccna-course', T0), false);
  assert.equal(popupBlocked(memoryStore(), '/', T0), false);
  assert.equal(popupBlocked(null, '/kids/courses', T0), false);
});
