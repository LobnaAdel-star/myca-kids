import assert from 'node:assert/strict';
import test from 'node:test';
// @ts-expect-error Node's type-strip runner requires the explicit TypeScript extension.
import { orderStatus, orderStatusDisplay } from './order-status.ts';

// App\Models\Order::STATUSES — the statuses the API can send for an order.
const BACKEND_ORDER_STATUSES = [
  'pending',
  'processing',
  'completed',
  'cancelled',
  'failed',
  'draft',
  'suspended',
  'refunded',
] as const;

test('every status the backend can send is recognised, not defaulted', () => {
  for (const status of BACKEND_ORDER_STATUSES) {
    assert.equal(orderStatus(status), status);
  }
});

test('a refunded or draft order is not reported as awaiting payment', () => {
  assert.notEqual(orderStatus('refunded'), 'pending');
  assert.notEqual(orderStatus('draft'), 'pending');
  assert.notEqual(orderStatusDisplay('refunded').label, orderStatusDisplay('pending').label);
  assert.notEqual(orderStatusDisplay('draft').label, orderStatusDisplay('pending').label);
});

test('an unknown or missing status falls back to awaiting payment', () => {
  assert.equal(orderStatus(undefined), 'pending');
  assert.equal(orderStatus(null), 'pending');
  assert.equal(orderStatus(''), 'pending');
  assert.equal(orderStatus('PAID'), 'pending');
});

test('each status has its own label', () => {
  const labels = BACKEND_ORDER_STATUSES.map((status) => orderStatusDisplay(status).label);
  assert.equal(new Set(labels).size, labels.length);
});

test('the badge reads its label and variant from the same mapping', () => {
  assert.deepEqual(orderStatusDisplay('refunded'), { label: 'مُسترَد', variant: 'info' });
  assert.deepEqual(orderStatusDisplay('pending'), { label: 'بانتظار الدفع', variant: 'warning' });
  assert.deepEqual(orderStatusDisplay('draft'), { label: 'مسودة', variant: 'neutral' });
});
