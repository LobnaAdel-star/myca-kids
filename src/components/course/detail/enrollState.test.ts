import assert from 'node:assert/strict';
import { test } from 'node:test';
import { courseEnrollBusy } from './enrollState.ts';

const base = { enrolling: false, requested: false, isEnrolled: false };

test('the button is idle before anything is clicked', () => {
  assert.equal(courseEnrollBusy(base), false);
});

test('the button is busy while the request is in flight', () => {
  assert.equal(courseEnrollBusy({ ...base, enrolling: true }), true);
});

test('the gap after the POST resolves stays busy, so a second tap is refused', () => {
  assert.equal(courseEnrollBusy({ ...base, requested: true }), true);
  assert.equal(courseEnrollBusy({ ...base, requested: true, enrolling: true }), true);
});

test('the enrolled prop ends it, whatever else is set', () => {
  for (const state of [
    { ...base, isEnrolled: true },
    { ...base, isEnrolled: true, enrolling: true },
    { ...base, isEnrolled: true, requested: true },
  ]) {
    assert.equal(courseEnrollBusy(state), false, JSON.stringify(state));
  }
});
