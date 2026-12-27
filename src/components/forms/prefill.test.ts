import assert from 'node:assert/strict';
import { test } from 'node:test';
import { withPrefill } from './prefill.ts';

const defaults = { full_name: '', email: '', subject: '', message: '' };

test('a known value replaces the field default', () => {
  const values = withPrefill(defaults, { full_name: 'Lobna Adle', email: 'lobna@example.com' });
  assert.equal(values.full_name, 'Lobna Adle');
  assert.equal(values.email, 'lobna@example.com');
});

// The visitor must not be handed a blank field where the form had a default, and we must not
// invent a value the profile does not hold.
test('a missing or blank known value leaves the default alone', () => {
  const values = withPrefill({ ...defaults, subject: 'استفسار' }, { full_name: '', email: undefined });
  assert.equal(values.full_name, '');
  assert.equal(values.email, '');
  assert.equal(values.subject, 'استفسار');
});

test('a known value for a field the form does not have is ignored', () => {
  const values = withPrefill(defaults, { phone: '+201289702406' });
  assert.deepEqual(Object.keys(values).sort(), Object.keys(defaults).sort());
  assert.equal('phone' in values, false);
});

test('no known values at all leaves the form exactly as defined', () => {
  assert.deepEqual(withPrefill(defaults, undefined), defaults);
});
