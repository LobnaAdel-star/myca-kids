import assert from 'node:assert/strict';
import { test } from 'node:test';

import { SIGNUP_PHONE_PATTERN } from './phoneRules.ts';

test('sign-up refuses a plus sign that is not followed by a country code', () => {
  for (const phone of ['+0501234567', '+ 050 123 4567', '+00966501234567']) {
    assert.equal(SIGNUP_PHONE_PATTERN.test(phone), false, phone);
  }
});

test('sign-up keeps accepting international and local numbers', () => {
  for (const phone of ['+966501234567', '+20 100 123 4567', '00966501234567', '0501234567', '501234567']) {
    assert.equal(SIGNUP_PHONE_PATTERN.test(phone), true, phone);
  }
});
