import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isCrossSite, isNotJson, refuseSessionPost } from './session-origin.ts';

function headers(init: Record<string, string>): Headers {
  return new Headers(init);
}

test('a cross-site request is refused', () => {
  assert.equal(isCrossSite(headers({ 'sec-fetch-site': 'cross-site', origin: 'https://evil.example', host: 'my-communication.com' })), true);
  assert.equal(isCrossSite(headers({ origin: 'https://evil.example', host: 'my-communication.com' })), true);
});

test('a same-origin request is allowed', () => {
  assert.equal(isCrossSite(headers({ 'sec-fetch-site': 'same-origin', origin: 'https://my-communication.com', host: 'my-communication.com' })), false);
  assert.equal(isCrossSite(headers({ origin: 'https://my-communication.com', host: 'my-communication.com' })), false);
});

// A request with no Origin is a same-origin navigation or a server-side call; it carries no
// cross-site intent to refuse.
test('a request with no origin header is allowed', () => {
  assert.equal(isCrossSite(headers({ host: 'my-communication.com' })), false);
});

test('a form post with a text/plain body is not accepted as JSON', () => {
  assert.equal(isNotJson(headers({ 'content-type': 'text/plain' })), true);
  assert.equal(isNotJson(headers({})), true);
  assert.equal(isNotJson(headers({ 'content-type': 'application/json' })), false);
  assert.equal(isNotJson(headers({ 'content-type': 'application/json; charset=utf-8' })), false);
});

test('the refusal names the reason', () => {
  const crossSite = refuseSessionPost(headers({ 'sec-fetch-site': 'cross-site', 'content-type': 'application/json' }));
  assert.equal(crossSite?.status, 403);
  assert.equal(crossSite?.code, 'CrossOrigin');

  const formPost = refuseSessionPost(headers({ 'content-type': 'text/plain' }));
  assert.equal(formPost?.status, 415);
  assert.equal(formPost?.code, 'UnsupportedMediaType');

  assert.equal(refuseSessionPost(headers({ 'content-type': 'application/json' })), null);
});

// Sign-out ignores its body, so a bodyless POST must still sign out — but it must still be
// same-origin.
test('sign-out is exempt from the JSON rule but not from the cross-site rule', () => {
  assert.equal(refuseSessionPost(headers({}), { requireJson: false }), null);
  const crossSite = refuseSessionPost(headers({ origin: 'https://evil.example', host: 'my-communication.com' }), { requireJson: false });
  assert.equal(crossSite?.status, 403);
});
