import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
// @ts-expect-error Node's type-strip runner requires the explicit TypeScript extension.
import { attributionFromUrl, captureAttribution, carryQuery, clearAttribution, readAttribution, readLastTouchAttribution } from './attribution.ts';

const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.parse('2026-11-02T10:00:00Z');
const store = new Map<string, string>();

function visit(search: string, referrer = '') {
  Object.assign(globalThis, {
    window: {
      location: { search, pathname: '/bootcamps/x' },
      localStorage: {
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, value: string) => void store.set(key, value),
        removeItem: (key: string) => void store.delete(key),
      },
    },
    document: { referrer },
  });
}

beforeEach(() => store.clear());

test('a campaign visit is captured with its landing page and referrer', () => {
  visit('?utm_source=google&utm_campaign=telecom&gclid=abc&other=1', 'https://www.google.com/');
  captureAttribution(NOW);
  assert.deepEqual(readAttribution(NOW), {
    utm_source: 'google',
    utm_campaign: 'telecom',
    gclid: 'abc',
    referrer: 'https://www.google.com/',
    landing_page: '/bootcamps/x?utm_source=google&utm_campaign=telecom&gclid=abc&other=1',
    captured_at: '2026-11-02T10:00:00.000Z',
  });
});

test('direct traffic stores nothing', () => {
  visit('');
  captureAttribution(NOW);
  assert.equal(store.size, 0);
  assert.equal(readAttribution(NOW), null);
});

test('later visits never replace the first touch while it is fresh', () => {
  visit('?utm_source=facebook');
  captureAttribution(NOW);
  visit('?utm_source=newsletter');
  captureAttribution(NOW + 5 * DAY);
  assert.equal(readAttribution(NOW + 5 * DAY)?.utm_source, 'facebook');
});

test('an expired first touch is dropped and a new campaign replaces it', () => {
  visit('?utm_source=facebook');
  captureAttribution(NOW);
  assert.equal(readAttribution(NOW + 31 * DAY), null);
  visit('');
  captureAttribution(NOW + 31 * DAY);
  assert.equal(store.size, 0);
  visit('?utm_source=newsletter');
  captureAttribution(NOW + 32 * DAY);
  assert.equal(readAttribution(NOW + 32 * DAY)?.utm_source, 'newsletter');
});

test('stored values without a capture time, or corrupt values, are ignored', () => {
  visit('');
  store.set('lp_attr', JSON.stringify({ utm_source: 'legacy' }));
  assert.equal(readAttribution(NOW), null);
  store.set('lp_attr', '{oops');
  assert.equal(readAttribution(NOW), null);
});

test('values are trimmed and clipped to what the API accepts', () => {
  const long = 'x'.repeat(300);
  assert.equal(attributionFromUrl(`?utm_source=${long}`).utm_source.length, 190);
  assert.deepEqual(attributionFromUrl('?utm_source=%20%20&utm_medium=%20cpc%20'), { utm_medium: 'cpc' });
});

test('storage failures never throw', () => {
  Object.assign(globalThis, { window: { location: { search: '?utm_source=a', pathname: '/' } }, document: { referrer: '' } });
  captureAttribution(NOW);
  assert.equal(readAttribution(NOW), null);
});

test('the last touch follows every campaign visit while the first touch stays', () => {
  visit('?utm_source=facebook&fbclid=f1');
  captureAttribution(NOW);
  visit('?utm_source=google&gclid=g2');
  captureAttribution(NOW + 3 * DAY);
  assert.equal(readAttribution(NOW + 3 * DAY)?.utm_source, 'facebook');
  assert.equal(readAttribution(NOW + 3 * DAY)?.fbclid, 'f1');
  assert.equal(readLastTouchAttribution(NOW + 3 * DAY)?.utm_source, 'google');
  assert.equal(readLastTouchAttribution(NOW + 3 * DAY)?.gclid, 'g2');
  assert.equal(readLastTouchAttribution(NOW + 3 * DAY)?.fbclid, undefined);
});

test('a visit without campaign parameters leaves both touches untouched', () => {
  visit('?utm_source=facebook');
  captureAttribution(NOW);
  visit('');
  captureAttribution(NOW + DAY);
  assert.equal(readAttribution(NOW + DAY)?.utm_source, 'facebook');
  assert.equal(readLastTouchAttribution(NOW + DAY)?.utm_source, 'facebook');
});

test('the first and last touch are the same on a single campaign visit', () => {
  visit('?utm_source=google&gclid=g1');
  captureAttribution(NOW);
  assert.deepEqual(readLastTouchAttribution(NOW), readAttribution(NOW));
});

test('an expired last touch is dropped and the next campaign becomes both touches', () => {
  visit('?utm_source=facebook');
  captureAttribution(NOW);
  visit('?utm_source=newsletter');
  captureAttribution(NOW + 31 * DAY);
  assert.equal(readAttribution(NOW + 31 * DAY)?.utm_source, 'newsletter');
  assert.equal(readLastTouchAttribution(NOW + 31 * DAY)?.utm_source, 'newsletter');
});

test('clearing removes both touches', () => {
  visit('?utm_source=google');
  captureAttribution(NOW);
  clearAttribution();
  assert.equal(store.size, 0);
});

test('carryQuery keeps every campaign and click-id parameter, with the original values, on the next path', () => {
  const search = '?utm_source=google&utm_medium=cpc&utm_campaign=spring%20camp&utm_term=a+b&utm_content=x&gclid=G1&fbclid=F1&other=1';
  const next = new URLSearchParams(carryQuery('/checkout', search).split('?')[1]);
  assert.equal(next.get('utm_source'), 'google');
  assert.equal(next.get('utm_medium'), 'cpc');
  assert.equal(next.get('utm_campaign'), 'spring camp');
  assert.equal(next.get('utm_term'), 'a b');
  assert.equal(next.get('utm_content'), 'x');
  assert.equal(next.get('gclid'), 'G1');
  assert.equal(next.get('fbclid'), 'F1');
  assert.equal(next.has('other'), false);
});

test('carryQuery never overwrites a parameter the destination already has and keeps its fragment', () => {
  assert.equal(carryQuery('/checkout/return?order=8', '?gclid=G1'), '/checkout/return?order=8&gclid=G1');
  assert.equal(carryQuery('/checkout?gclid=mine', '?gclid=theirs'), '/checkout?gclid=mine');
  assert.equal(carryQuery('/checkout#pay', '?fbclid=F1'), '/checkout?fbclid=F1#pay');
});

test('carryQuery leaves the path untouched when the current URL has no campaign parameter', () => {
  assert.equal(carryQuery('/checkout', '?email=a%40b.c&other=1'), '/checkout');
  assert.equal(carryQuery('/checkout', ''), '/checkout');
  assert.equal(carryQuery('/checkout/return?order=8', '?'), '/checkout/return?order=8');
});
