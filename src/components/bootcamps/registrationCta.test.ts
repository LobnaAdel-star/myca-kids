import assert from 'node:assert/strict';
import test from 'node:test';
// @ts-expect-error Node's type-strip runner requires the explicit TypeScript extension.
import { registrationCta, type RegistrationCtaInput } from './registrationCta.ts';

const base: RegistrationCtaInput = { hasSchedule: true, state: 'open', effectivePriceMinor: 1000, registration: null, openOrder: null, seatLimited: true };

test('registration decision order', () => {
  assert.equal(registrationCta({ ...base, registration: { status: 'confirmed', orderId: '1', pendingReason: null } }).kind, 'registered');
  assert.equal(registrationCta({ ...base, registration: { status: 'pending', orderId: '1', pendingReason: 'awaiting_seat' } }).kind, 'pending');
  assert.equal(registrationCta({ ...base, hasSchedule: false }).kind, 'unavailable');
  assert.deepEqual(registrationCta({ ...base, state: 'ended', openOrder: { id: '1', canResumePayment: true, canCancel: false } }), { kind: 'unavailable', label: 'انتهى المعسكر' });
  assert.equal(registrationCta({ ...base, effectivePriceMinor: null }).kind, 'unavailable');
  assert.equal(registrationCta({ ...base, effectivePriceMinor: 0, openOrder: { id: '1', canResumePayment: true, canCancel: false } }).kind, 'free');
  assert.equal(registrationCta({ ...base, openOrder: { id: '1', canResumePayment: true, canCancel: false } }).kind, 'resume');
  assert.deepEqual(registrationCta({ ...base, openOrder: { id: '1', canResumePayment: false, canCancel: true } }), { kind: 'paid', label: 'سجّل الآن', orderId: '1' });
});

test('a bootcamp without a seat limit never waits for a seat', () => {
  const open = { ...base, seatLimited: false, state: 'open' as const };
  const unpaid = { status: 'pending', orderId: '1', pendingReason: null };
  assert.equal(registrationCta({ ...open, registration: unpaid, openOrder: { id: '1', canResumePayment: true, canCancel: true } }).kind, 'resume');
  assert.equal(registrationCta({ ...open, registration: unpaid, openOrder: { id: '1', canResumePayment: false, canCancel: true } }).kind, 'paid');
  assert.deepEqual(registrationCta({ ...open, registration: unpaid }), { kind: 'pending', note: 'تم استلام طلبك، وجارٍ تأكيد اشتراكك.' });
  assert.equal(registrationCta({ ...open, registration: { ...unpaid, status: 'confirmed' } }).kind, 'registered');
});
