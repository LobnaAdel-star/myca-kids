import assert from 'node:assert/strict';
import { test } from 'node:test';
// @ts-expect-error Node's type-strip runner requires the explicit TypeScript extension.
import { formNameFor, leadPayload, signUpPayload } from './conversionPayloads.ts';

test('a lead matches the tracking plan shape', () => {
  assert.deepEqual(leadPayload(4, '98765'), {
    form_name: 'consultation',
    lead_id: 'LEAD-98765',
    value: 0,
    currency: 'USD',
  });
});

test('every known form has a fixed, readable name', () => {
  const names = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(formNameFor);
  assert.deepEqual(names, [
    'newsletter',
    'contact',
    'certificate_partnership',
    'consultation',
    'download',
    'bundle_inquiry',
    'booklet_inquiry',
    'bootcamp_inquiry',
    'contact',
  ]);
  for (const name of names) assert.match(name, /^[a-z_]+$/);
});

test('an unknown form still gets a stable name', () => {
  assert.equal(formNameFor(42), 'form_42');
});

test('the lead id is unique per submission', () => {
  assert.notEqual(leadPayload(8, '1').lead_id, leadPayload(8, '2').lead_id);
});

test('a lead carries no personal data', () => {
  assert.deepEqual(Object.keys(leadPayload(8, '1')).sort(), ['currency', 'form_name', 'lead_id', 'value']);
});

test('a sign up carries only its method', () => {
  assert.deepEqual(signUpPayload('email'), { method: 'email' });
});
