import assert from 'node:assert/strict';
import test from 'node:test';
import { ownsItsOwnCsp } from './cspOwnership.ts';

test('the certificate image keeps the sandbox policy its route sets', () => {
  assert.equal(ownsItsOwnCsp('/certificates/ABC123/image'), true);
  assert.equal(ownsItsOwnCsp('/certificates/ABC123/image/'), true);
});

test('pages and other certificate routes still get the proxy policy', () => {
  assert.equal(ownsItsOwnCsp('/'), false);
  assert.equal(ownsItsOwnCsp('/certificates'), false);
  assert.equal(ownsItsOwnCsp('/certificates/ABC123/download'), false);
  assert.equal(ownsItsOwnCsp('/certificates/ABC123/image/extra'), false);
});
