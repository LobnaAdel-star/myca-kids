import assert from 'node:assert/strict';
import test from 'node:test';
// @ts-expect-error Node's type-strip runner requires the explicit TypeScript extension.
import { trustedTapCheckoutUrl } from './tapCheckoutUrl.ts';

test('accepts Tap hosted-checkout and authentication URLs', () => {
  for (const value of [
    'https://tap.company/checkout',
    'https://checkout.payments.tap.company/hosted',
    'https://authenticate.alpha.tap.company/redirect/auth_payer_123',
    'https://tap.company:443/checkout',
  ]) {
    assert.equal(trustedTapCheckoutUrl(value)?.toString(), new URL(value).toString());
  }
});

test('rejects insecure, lookalike, credentialed, and malformed URLs', () => {
  for (const value of [
    'http://checkout.tap.company/hosted',
    'https://tap.company.evil.test/hosted',
    'https://eviltap.company/hosted',
    'https://user@example.com@tap.company/hosted',
    'https://tap.company:8443/hosted',
    'not a URL',
  ]) {
    assert.equal(trustedTapCheckoutUrl(value), null);
  }
});
