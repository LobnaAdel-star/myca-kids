import assert from 'node:assert/strict';
import test from 'node:test';

import { isSessionRenderedRequest, PRIVATE_CDN_HEADERS, withVaryCookie } from './cache-policy.ts';

test('a document navigation is session rendered, whoever asks for it', () => {
  const html = new Headers({ accept: 'text/html,application/xhtml+xml' });
  assert.equal(isSessionRenderedRequest('GET', html, new URLSearchParams()), true);

  const document = new Headers({ 'sec-fetch-dest': 'document' });
  assert.equal(isSessionRenderedRequest('GET', document, new URLSearchParams()), true);
});

test('an RSC payload is session rendered even without an html accept header', () => {
  const headers = new Headers({ accept: 'text/x-component' });
  assert.equal(isSessionRenderedRequest('GET', headers, new URLSearchParams('_rsc=abc')), true);
});

test('asset and api requests are not session rendered', () => {
  const asset = new Headers({ accept: '*/*' });
  assert.equal(isSessionRenderedRequest('GET', asset, new URLSearchParams()), false);
  assert.equal(isSessionRenderedRequest('POST', new Headers({ accept: 'text/html' }), new URLSearchParams()), false);
});

test('the private headers carry no-store for every cache that might sit in front of us', () => {
  assert.equal(PRIVATE_CDN_HEADERS['Cache-Control'], 'private, no-store, max-age=0, must-revalidate');
  assert.equal(PRIVATE_CDN_HEADERS['Cloudflare-CDN-Cache-Control'], 'private, no-store');
  assert.equal(PRIVATE_CDN_HEADERS['CDN-Cache-Control'], 'private, no-store');
  assert.equal(PRIVATE_CDN_HEADERS['Surrogate-Control'], 'no-store');
});

test('Vary keeps what the framework set and adds Cookie once', () => {
  assert.equal(withVaryCookie('rsc, next-router-state-tree'), 'rsc, next-router-state-tree, Cookie');
  assert.equal(withVaryCookie('rsc, cookie'), 'rsc, cookie');
  assert.equal(withVaryCookie(null), 'Cookie');
});
