import assert from 'node:assert/strict';
import test from 'node:test';
// @ts-expect-error Node's type-strip runner requires the explicit TypeScript extension.
import { isInteractiveLabUrl } from './lab-url.ts';

const SITE = 'https://my-communication.com';

test('a relative lab path is a lab', () => {
  assert.equal(isInteractiveLabUrl('/labs/little-signal.html', SITE), true);
  assert.equal(isInteractiveLabUrl('labs/little-signal.html', SITE), true);
});

test('the full lab URL on the site domain is a lab, with or without www', () => {
  assert.equal(isInteractiveLabUrl('https://my-communication.com/labs/little-signal.html', SITE), true);
  assert.equal(isInteractiveLabUrl('https://www.my-communication.com/labs/little-signal.html', SITE), true);
  assert.equal(isInteractiveLabUrl('https://my-communication.com/labs/little-signal.html', 'https://www.my-communication.com'), true);
});

test('a lab on another host or a look-alike host is not a lab', () => {
  assert.equal(isInteractiveLabUrl('https://evil.example/labs/little-signal.html', SITE), false);
  assert.equal(isInteractiveLabUrl('https://my-communication.com.evil.example/labs/little-signal.html', SITE), false);
});

test('paths that merely contain labs are not labs', () => {
  assert.equal(isInteractiveLabUrl('/labsx/little-signal.html', SITE), false);
  assert.equal(isInteractiveLabUrl('/other/labs/little-signal.html', SITE), false);
  assert.equal(isInteractiveLabUrl('https://my-communication.com/videos/labs/x.mp4', SITE), false);
});

test('missing or non-web URLs are not labs', () => {
  assert.equal(isInteractiveLabUrl(null, SITE), false);
  assert.equal(isInteractiveLabUrl(undefined, SITE), false);
  assert.equal(isInteractiveLabUrl('', SITE), false);
  assert.equal(isInteractiveLabUrl('javascript:/labs/x', SITE), false);
});
