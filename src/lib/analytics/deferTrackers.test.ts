import assert from 'node:assert/strict';
import { test } from 'node:test';
// @ts-expect-error Node's type-strip runner requires the explicit TypeScript extension.
import { shouldDeferTrackers } from './deferTrackers.ts';

test('marketing and content pages wait for the first interaction', () => {
  for (const path of ['/', '/courses', '/courses/ccna', '/bootcamps/ai-bootcamp', '/blog/post', '/checkouts-guide', '/carts']) {
    assert.equal(shouldDeferTrackers(path), true, path);
  }
});

test('payment pages load trackers at once so the purchase event is never lost', () => {
  for (const path of ['/checkout', '/checkout/success', '/cart', '/cart/', '/app/return']) {
    assert.equal(shouldDeferTrackers(path), false, path);
  }
});

test('the consultation ad landing counts its page view at once, and only that path', () => {
  assert.equal(shouldDeferTrackers('/consultation'), false);
  assert.equal(shouldDeferTrackers('/consultations'), true);
});
