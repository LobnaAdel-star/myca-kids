import assert from 'node:assert/strict';
import { test } from 'node:test';

// @ts-expect-error Node's type-strip runner requires the explicit TypeScript extension.
import { itemsLeftAfterOrder } from '../../lib/cart/paidItems.ts';
// @ts-expect-error Node's type-strip runner requires the explicit TypeScript extension.
import { readTabbyReturn, tabbyReturnFrom } from './tabbyReturn.ts';

test('the cancel and failure URLs of the Saudi and Emirates stores lead back to checkout', () => {
  for (const store of ['tabby', 'tabbyae']) {
    assert.equal(tabbyReturnFrom(store, 'cancel'), 'cancelled');
    assert.equal(tabbyReturnFrom(store, 'failure'), 'failed');
  }
});

test('a successful return and every other provider keep the order status page', () => {
  for (const store of ['tabby', 'tabbyae']) {
    assert.equal(tabbyReturnFrom(store, 'success'), null);
    assert.equal(tabbyReturnFrom(store, 'toString'), null);
    assert.equal(tabbyReturnFrom(store, null), null);
  }
  assert.equal(tabbyReturnFrom('tap', 'cancel'), null);
  assert.equal(tabbyReturnFrom('toString', 'cancel'), null);
  assert.equal(tabbyReturnFrom(null, 'failure'), null);
});

test('checkout only accepts the two return outcomes it knows', () => {
  assert.equal(readTabbyReturn('cancelled'), 'cancelled');
  assert.equal(readTabbyReturn('failed'), 'failed');
  for (const value of ['success', 'paid', '', undefined, ['cancelled']]) {
    assert.equal(readTabbyReturn(value), null);
  }
});

const cartItem = (type: 'course' | 'bundle' | 'bootcamp', id: string) => ({ type, id, slug: id, title: id, thumbnailUrl: null });

test('a paid order releases only its own lines from the cart', () => {
  const cart = [cartItem('bootcamp', '7'), cartItem('course', '3'), cartItem('bundle', '5')];

  assert.deepEqual(itemsLeftAfterOrder(cart, [{ courseId: null, bundleId: null, bootcampId: '7' }]), [cart[1], cart[2]]);
  assert.deepEqual(itemsLeftAfterOrder(cart, [{ courseId: '9', bundleId: '5' }, { courseId: '3', bundleId: null }]), [cart[0]]);
  assert.deepEqual(
    itemsLeftAfterOrder(cart, [{ courseId: '3', bundleId: null }, { courseId: '9', bundleId: '5' }, { courseId: null, bundleId: null, bootcampId: '7' }]),
    [],
  );
});

test('a course and a bootcamp sharing an id are told apart', () => {
  const cart = [cartItem('bootcamp', '3'), cartItem('course', '3')];

  assert.deepEqual(itemsLeftAfterOrder(cart, [{ courseId: '3', bundleId: null }]), [cart[0]]);
});
