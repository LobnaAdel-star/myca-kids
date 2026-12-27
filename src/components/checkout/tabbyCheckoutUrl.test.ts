import assert from 'node:assert/strict';
import test from 'node:test';
// @ts-expect-error Node's type-strip runner requires the explicit TypeScript extension.
import { trustedTabbyCheckoutUrl } from './tabbyCheckoutUrl.ts';

test('accepts the exact Tabby HPP hosts', () => {
  for (const value of [
    'https://checkout.tabby.ai/checkout/1',
    'https://checkout.tabby.sa/pay/abc123',
    'https://checkout.tabby.ai:443/checkout/1',
  ]) {
    assert.equal(trustedTabbyCheckoutUrl(value)?.toString(), new URL(value).toString());
  }
});

test('rejects any other host, subdomain or suffix lookalike', () => {
  for (const value of [
    'https://tabby.ai/checkout',
    'https://checkout.tabby.com/checkout',
    'https://www.checkout.tabby.ai/checkout',
    'https://checkout.tabby.ai.evil.test/checkout',
    'https://checkout.tabby.sa.evil.test/checkout',
    'https://eviltabby.ai/checkout',
  ]) {
    assert.equal(trustedTabbyCheckoutUrl(value), null, value);
  }
});

test('rejects insecure, credentialed, wrong-port, and malformed URLs', () => {
  for (const value of [
    'http://checkout.tabby.ai/checkout',
    'https://user@checkout.tabby.ai/checkout',
    'https://user:pass@checkout.tabby.ai/checkout',
    'https://checkout.tabby.sa:8443/checkout',
    'not a URL',
  ]) {
    assert.equal(trustedTabbyCheckoutUrl(value), null, value);
  }
});