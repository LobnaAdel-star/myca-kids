import assert from 'node:assert/strict';
import test from 'node:test';
import {
  availabilityVerdict,
  USERNAME_CHECK_PATH,
  USERNAME_PATTERN,
  // @ts-expect-error Node's type-strip runner requires the explicit TypeScript extension.
} from './usernameRules.ts';

test('pattern accepts lowercase letters, digits and single inner separators', () => {
  for (const ok of ['abc', 'ahmed_99', 'mazen.amer', 'roro-99-00', 'a1b', '123', 'a.b_c-d']) {
    assert.equal(USERNAME_PATTERN.test(ok), true, ok);
  }
});

test('pattern rejects edge separators, doubled separators, uppercase, @ and non-ASCII', () => {
  for (const bad of [
    '',
    '.abc',
    'abc.',
    '_abc',
    'abc-',
    'a..b',
    'a._b',
    'a__b',
    'Ahmed',
    'ahmed@x.com',
    'mazen amer',
    'محمد',
    'abc\n',
  ]) {
    assert.equal(USERNAME_PATTERN.test(bad), false, JSON.stringify(bad));
  }
});

test('availability check goes to the public auth endpoint', () => {
  assert.equal(USERNAME_CHECK_PATH, '/auth/username-available');
});

test('verdict is null on failure or without data', () => {
  assert.equal(availabilityVerdict(undefined, false), null);
  assert.equal(availabilityVerdict(undefined, true), null);
  assert.equal(availabilityVerdict({ available: false, reason: 'taken' }, true), null);
});

test('verdict maps every reason', () => {
  assert.equal(availabilityVerdict({ available: true, reason: null }, false), 'available');
  assert.equal(availabilityVerdict({ available: false, reason: 'taken' }, false), 'taken');
  assert.equal(availabilityVerdict({ available: false, reason: 'invalid' }, false), 'unavailable');
  assert.equal(availabilityVerdict({ available: false, reason: 'reserved' }, false), 'unavailable');
  assert.equal(availabilityVerdict({ available: false, reason: null }, false), null);
});
