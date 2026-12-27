import assert from 'node:assert/strict';
import test from 'node:test';
// @ts-expect-error Node's type-strip runner requires the explicit TypeScript extension.
import { cartPrefillPath, readBundleIds, readCouponCode, readCourseIds, readHandoff, tokenLifetime } from './handoff.ts';

const JWT_HEADER = 'eyJhbGciOiJIUzI1NiJ9';

function jwt(payload: object): string {
  const body = btoa(JSON.stringify(payload)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
  return `${JWT_HEADER}.${body}.c2lnbmF0dXJl`;
}

test('course ids keep order, drop junk and duplicates', () => {
  assert.deepEqual(readCourseIds('19, 5,45,abc,5,-1,0,27', 20), ['19', '5', '45', '27']);
  assert.deepEqual(readCourseIds('', 20), []);
  assert.deepEqual(readCourseIds(null, 20), []);
});

test('course ids are capped at the cart limit', () => {
  const many = Array.from({ length: 30 }, (_, i) => String(i + 1)).join(',');
  assert.equal(readCourseIds(many, 20).length, 20);
});

test('bundle ids keep order, drop junk and duplicates, and are capped at the cart limit', () => {
  assert.deepEqual(readBundleIds('19, 5,45,abc,5,-1,0,27', 20), ['19', '5', '45', '27']);
  assert.deepEqual(readBundleIds('', 20), []);
  assert.deepEqual(readBundleIds(null, 20), []);
  const many = Array.from({ length: 30 }, (_, i) => String(i + 1));
  assert.deepEqual(readBundleIds(many.join(','), 20), many.slice(0, 20));
});

test('coupon codes must be plain codes', () => {
  assert.equal(readCouponCode(' LPAB12CD34 '), 'LPAB12CD34');
  assert.equal(readCouponCode('start15'), 'start15');
  assert.equal(readCouponCode('<script>'), null);
  assert.equal(readCouponCode(''), null);
  assert.equal(readCouponCode('x'.repeat(65)), null);
});

test('the career link is read from its query parameters', () => {
  const token = jwt({ exp: 2_000_000_000 });
  const params = new URLSearchParams({ api: 'auth', token, course_ids: '19,5', coupon_code: 'LP12345678' });
  assert.deepEqual(readHandoff(params, 20), { token, courseIds: ['19', '5'], couponCode: 'LP12345678' });
});

test('a malformed token is ignored', () => {
  const params = new URLSearchParams({ token: 'bad token"', course_ids: '19' });
  assert.equal(readHandoff(params, 20).token, null);
});

test('the cart path carries courses, bundles and coupon but never the token', () => {
  assert.equal(
    cartPrefillPath(['19', '5'], ['3'], 'LP12345678'),
    '/cart?courses=19%2C5&bundles=3&coupon=LP12345678',
  );
  assert.equal(cartPrefillPath([], ['3', '12'], null), '/cart?bundles=3%2C12');
  assert.equal(cartPrefillPath(['19', '5'], [], 'LP12345678'), '/cart?courses=19%2C5&coupon=LP12345678');
  assert.equal(cartPrefillPath([], [], null), '/cart');
});

test('token lifetime comes from the exp claim', () => {
  const now = 1_700_000_000_000;
  assert.equal(tokenLifetime(jwt({ exp: 1_700_003_600 }), now), 3600);
  assert.equal(tokenLifetime(jwt({ sub: 1 }), now), undefined);
  assert.equal(tokenLifetime('not-a-jwt', now), undefined);
});
