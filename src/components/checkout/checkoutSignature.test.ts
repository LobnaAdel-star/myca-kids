import assert from 'node:assert/strict';
import test from 'node:test';
// @ts-expect-error Node's type-strip runner requires the explicit TypeScript extension.
import { checkoutRequestSignature } from './checkoutSignature.ts';

const base = {
  items: [
    { type: 'course' as const, id: '7' },
    { type: 'bundle' as const, id: '2' },
  ],
  gateway: 'tap',
  couponCode: null,
  currency: 'SAR',
};

test('the same request signs the same, whatever order the items arrive in', () => {
  const reversed = { ...base, items: [...base.items].reverse() };
  assert.equal(checkoutRequestSignature(base), checkoutRequestSignature(reversed));
});

test('gateway, coupon and currency each move the signature', () => {
  const signature = checkoutRequestSignature(base);
  assert.notEqual(checkoutRequestSignature({ ...base, gateway: 'stripe' }), signature);
  assert.notEqual(checkoutRequestSignature({ ...base, couponCode: 'LAUNCH20' }), signature);
  assert.notEqual(checkoutRequestSignature({ ...base, currency: 'AED' }), signature);
});

test('case and padding do not, matching the server normalisation', () => {
  const signature = checkoutRequestSignature({ ...base, couponCode: 'launch20' });
  assert.equal(
    checkoutRequestSignature({ ...base, couponCode: '  LAUNCH20 ' }),
    signature,
  );
  assert.equal(
    checkoutRequestSignature({ ...base, gateway: 'TAP', couponCode: 'Launch20' }),
    signature,
  );
});

test('a removed line changes the signature', () => {
  assert.notEqual(
    checkoutRequestSignature({ ...base, items: [base.items[0]] }),
    checkoutRequestSignature(base),
  );
});

test('an empty cart signs without throwing', () => {
  assert.equal(
    checkoutRequestSignature({ ...base, items: [], gateway: null, currency: null }),
    '|||',
  );
});
