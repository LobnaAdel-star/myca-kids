import assert from 'node:assert/strict';
import test from 'node:test';
import { confirmAppReturnPayment, paidAppReturnPath } from './app-return.ts';

test('only paid app checkouts redirect to the return page', () => {
  assert.equal(paidAppReturnPath(true, { id: '42', isPaid: true }), '/app/return?order=42');
  assert.equal(paidAppReturnPath(false, { id: '42', isPaid: true }), null);
  assert.equal(paidAppReturnPath(true, { id: '42', isPaid: false }), null);
  assert.equal(paidAppReturnPath(true, null), null);
});

test('the return page confirms the requested order using the API result', async () => {
  const paid = await confirmAppReturnPayment('42', async (id) => {
    assert.equal(id, '42');
    return { id, isPaid: true };
  });
  assert.equal(paid, true);
  assert.equal(await confirmAppReturnPayment('42', async (id) => ({ id, isPaid: false })), false);
  assert.equal(await confirmAppReturnPayment('42', async () => ({ id: '43', isPaid: true })), false);
});

test('unauthorized or inaccessible orders stay unconfirmed', async () => {
  for (const status of [401, 404, 503]) {
    assert.equal(await confirmAppReturnPayment('42', async () => {
      throw new Error(String(status));
    }), false);
  }
});

test('missing, ambiguous, and malformed order IDs skip the API lookup', async () => {
  for (const order of [undefined, ['42', '43'], '0', '../43']) {
    let called = false;
    assert.equal(await confirmAppReturnPayment(order, async () => {
      called = true;
      return { id: '42', isPaid: true };
    }), false);
    assert.equal(called, false);
  }
});
