import assert from 'node:assert/strict';
import test from 'node:test';
// @ts-expect-error Node's type-strip runner requires the explicit TypeScript extension.
import { apiAssetUrl, publicApiOrigin } from './asset-url.ts';

const PATH = '/api/v1/booklet-files/7/9?expires=1700000000&iat=1699999700&signature=abc';

test('joins the path to the origin of a base that carries /api/v1', () => {
  assert.equal(
    apiAssetUrl(PATH, 'https://api.example.com/api/v1'),
    'https://api.example.com/api/v1/booklet-files/7/9?expires=1700000000&iat=1699999700&signature=abc',
  );
});

test('a trailing slash on the base changes nothing', () => {
  assert.equal(apiAssetUrl(PATH, 'https://api.example.com/api/v1/'), apiAssetUrl(PATH, 'https://api.example.com/api/v1'));
});

test('a base with no path joins the same way', () => {
  assert.equal(apiAssetUrl(PATH, 'https://api.example.com'), `https://api.example.com${PATH}`);
  assert.equal(apiAssetUrl(PATH, 'http://127.0.0.1:8011'), `http://127.0.0.1:8011${PATH}`);
});

test('a path that would leave the API origin is refused', () => {
  for (const path of ['https://evil.test/x', '//evil.test/x', '/\\evil.test/x', 'booklet-files/7/9']) {
    assert.throws(() => apiAssetUrl(path, 'https://api.example.com/api/v1'), TypeError, path);
  }
});

test('the API origin is derived from the base, null when unparseable', () => {
  assert.equal(publicApiOrigin('https://api.example.com/api/v1/'), 'https://api.example.com');
  assert.equal(publicApiOrigin('http://127.0.0.1:8011/api/v1'), 'http://127.0.0.1:8011');
  assert.equal(publicApiOrigin('not a url'), null);
});
