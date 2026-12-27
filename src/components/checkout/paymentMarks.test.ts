import assert from 'node:assert/strict';
import test from 'node:test';
// @ts-expect-error Node's type-strip runner requires the explicit TypeScript extension.
import { marksFor, marksForAll } from './paymentMarks.ts';
import type { GatewayName } from '@/lib/api/payments';

const gateway = (name: GatewayName, config: Record<string, unknown> = {}) => ({
  name,
  label: name,
  mode: 'live' as const,
  supportsRefund: true,
  currencies: ['SAR'],
  config,
  requiresCardEntry: false,
  description: null,
});

test('a card gateway shows the schemes it settles', () => {
  assert.deepEqual(marksFor(gateway('stripe')), ['visa', 'mastercard']);
});

test('tap claims only cards, whatever the server publishes', () => {
  assert.deepEqual(marksFor(gateway('tap')), ['visa', 'mastercard']);
  const tap = gateway('tap', { payment_methods: [{ name: 'tabby' }, { name: 'apple_pay' }] });
  assert.deepEqual(marksFor(tap), ['visa', 'mastercard']);
});

test('both Tabby stores are standalone gateways with the Tabby mark', () => {
  assert.deepEqual(marksFor(gateway('tabby')), ['tabby']);
  assert.deepEqual(marksFor(gateway('tabbyae')), ['tabby']);
});

test('paypal shows only its own mark', () => {
  assert.deepEqual(marksFor(gateway('paypal')), ['paypal']);
});

test('the accepted row deduplicates across gateways and keeps order', () => {
  const marks = marksForAll([gateway('tap'), gateway('tabby'), gateway('paypal')]);
  assert.deepEqual(marks, ['visa', 'mastercard', 'tabby', 'paypal']);
});

test('no gateways means no claim at all', () => {
  assert.deepEqual(marksForAll([]), []);
});
