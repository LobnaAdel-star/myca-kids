import assert from 'node:assert/strict';
import { test } from 'node:test';
// @ts-expect-error Node's type-strip runner requires the explicit TypeScript extension.
import { isFreeOrder, purchasePayload } from './purchase.ts';

const toMajor = (minor: number, currency: string) => minor / (currency === 'KWD' ? 1000 : 100);

function order(overrides: Record<string, unknown> = {}) {
  return {
    id: 501,
    grantsAccess: true,
    gateway: 'stripe',
    currency: 'USD',
    totalMinor: 43200,
    baseCurrency: 'USD',
    baseTotalMinor: 43200,
    items: [
      { id: 1, courseId: 53, bundleId: null, bootcampId: null, title: 'Course name', basePriceMinor: 28300, baseCurrency: 'USD', quantity: 1 },
      { id: 2, courseId: null, bundleId: null, bootcampId: 9, title: 'Telecom bootcamp', basePriceMinor: 0, baseCurrency: 'USD', quantity: 1 },
    ],
    ...overrides,
  } as never;
}

test('the purchase matches the tracking plan shape exactly', () => {
  assert.deepEqual(purchasePayload(order(), toMajor), {
    ecommerce: {
      transaction_id: '501',
      value: 432,
      currency: 'USD',
      items: [
        { item_id: '53', item_name: 'Course name', quantity: 1, price: 283 },
        { item_id: '9', item_name: 'Telecom bootcamp', quantity: 1, price: 0 },
      ],
    },
  });
});

test('value is a number and the currency a three-letter code', () => {
  const { ecommerce } = purchasePayload(order(), toMajor);
  assert.equal(typeof ecommerce.value, 'number');
  assert.match(ecommerce.currency, /^[A-Z]{3}$/);
});

test('the transaction id is the order id as text', () => {
  assert.equal(purchasePayload(order({ id: 77 }), toMajor).ecommerce.transaction_id, '77');
});

test('the purchase reports the charged amount and currency, not the list price', () => {
  const { ecommerce } = purchasePayload(order({ totalMinor: 38880 }), toMajor);
  assert.equal(ecommerce.value, 388.8);
});

test('a converted charge keeps the charged currency and leaves unconvertible item prices out', () => {
  const { ecommerce } = purchasePayload(order({ currency: 'KWD', totalMinor: 16500, baseTotalMinor: 43200 }), toMajor);
  assert.equal(ecommerce.currency, 'KWD');
  assert.equal(ecommerce.value, 16.5);
  for (const item of ecommerce.items) assert.equal('price' in item, false);
});

test('nothing beyond the plan is sent with a purchase', () => {
  const { ecommerce } = purchasePayload(order(), toMajor);
  assert.deepEqual(Object.keys(ecommerce).sort(), ['currency', 'items', 'transaction_id', 'value']);
  for (const item of ecommerce.items) assert.deepEqual(Object.keys(item).sort(), ['item_id', 'item_name', 'price', 'quantity']);
});

test('a zero charge is a free order, never a purchase', () => {
  assert.equal(isFreeOrder(order({ totalMinor: 0 })), true);
  assert.equal(isFreeOrder(order()), false);
});

test('item_id is the product id: course, bootcamp or bundle, never the order line id', () => {
  const items = [
    { id: 11, courseId: 5, bundleId: null, bootcampId: null, title: 'C', basePriceMinor: 100, baseCurrency: 'USD', quantity: 1 },
    { id: 12, courseId: null, bundleId: null, bootcampId: 7, title: 'B', basePriceMinor: 100, baseCurrency: 'USD', quantity: 1 },
    { id: 13, courseId: null, bundleId: 3, bootcampId: null, title: 'P', basePriceMinor: 100, baseCurrency: 'USD', quantity: 1 },
  ];
  const ids = purchasePayload(order({ items }), toMajor).ecommerce.items.map((item) => item.item_id);
  assert.deepEqual(ids, ['5', '7', '3']);
});

test('a line with no product id left (a deleted course) falls back to the order line id', () => {
  const items = [{ id: 14, courseId: null, bundleId: null, bootcampId: null, title: 'Old', basePriceMinor: 100, baseCurrency: 'USD', quantity: 1 }];
  assert.equal(purchasePayload(order({ items }), toMajor).ecommerce.items[0].item_id, '14');
});
