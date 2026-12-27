import assert from 'node:assert/strict';
import { test } from 'node:test';
// @ts-expect-error Node's type-strip runner requires the explicit TypeScript extension.
import { directionOf, localeFromPath, parseLocale } from './locale.ts';

test('only the /en prefix selects English', () => {
  assert.equal(localeFromPath('/en'), 'en');
  assert.equal(localeFromPath('/en/bootcamps/x'), 'en');
  for (const path of ['/', '/bootcamps/x', '/english', '/enroll', '/bootcamps/en']) assert.equal(localeFromPath(path), 'ar');
});

test('anything but "en" falls back to Arabic, right to left', () => {
  assert.equal(parseLocale('en'), 'en');
  for (const value of ['ar', 'EN', 'fr', '', null, undefined]) assert.equal(parseLocale(value), 'ar');
  assert.equal(directionOf('ar'), 'rtl');
  assert.equal(directionOf('en'), 'ltr');
});
