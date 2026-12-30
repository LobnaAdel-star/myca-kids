import assert from 'node:assert/strict';
import test from 'node:test';
import { registerTsResolver } from '../../../scripts/test-ts-resolver.mjs';

const hooks = registerTsResolver();
const { cookieValue, countryFromHeaders, resolveInitialCurrency } = await import('./resolve.ts');
hooks.deregister();

const PRICED = ['AED', 'EGP', 'EUR', 'GBP', 'KWD', 'SAR', 'USD'];

const resolve = (overrides = {}) =>
  resolveInitialCurrency({ saved: null, country: null, priced: PRICED, base: 'USD', ...overrides });

test('renders the visitor country currency on the server', () => {
  assert.deepEqual(resolve({ country: 'SA' }), { code: 'SAR', source: 'geo' });
  assert.deepEqual(resolve({ country: 'EG' }), { code: 'EGP', source: 'geo' });
  assert.deepEqual(resolve({ country: 'sa' }), { code: 'SAR', source: 'geo' });
});

test('the saved currency cookie wins over the country', () => {
  assert.deepEqual(resolve({ saved: 'EGP', country: 'SA' }), { code: 'EGP', source: 'preference' });
  assert.deepEqual(resolve({ saved: ' egp ', country: null }), { code: 'EGP', source: 'preference' });
});

test('a saved currency the site does not price falls back to the country', () => {
  assert.deepEqual(resolve({ saved: 'TRY', country: 'SA' }), { code: 'SAR', source: 'geo' });
  assert.deepEqual(resolve({ saved: 'TRY', country: null }), { code: 'USD', source: 'default' });
});

test('a country whose currency is not priced keeps USD', () => {
  assert.deepEqual(resolve({ country: 'TR' }), { code: 'USD', source: 'default' });
  assert.deepEqual(resolve({ country: 'JP' }), { code: 'USD', source: 'default' });
});

test('no country answer keeps USD', () => {
  for (const country of [null, '', 'XX', 'T1']) {
    assert.deepEqual(resolve({ country }), { code: 'USD', source: 'default' }, String(country));
  }
});

test('the fallback is the base currency when USD is not priced', () => {
  assert.deepEqual(resolve({ priced: ['EGP', 'SAR'], base: 'SAR', country: 'EG' }), {
    code: 'EGP',
    source: 'geo',
  });
  assert.deepEqual(resolve({ priced: ['EGP', 'SAR'], base: 'SAR', country: null }), {
    code: 'SAR',
    source: 'default',
  });
});

test('reads the first country header the CDN actually sets', () => {
  const headers = (values) => (name) => values[name];

  assert.equal(countryFromHeaders(headers({ 'cf-ipcountry': 'SA' })), 'SA');
  assert.equal(countryFromHeaders(headers({ 'cf-ipcountry': 'sa ' })), 'SA');
  assert.equal(countryFromHeaders(headers({ 'cloudfront-viewer-country': 'EG' })), 'EG');
  assert.equal(
    countryFromHeaders(headers({ 'cf-ipcountry': 'XX', 'x-vercel-ip-country': 'KW' })),
    'KW',
  );
  assert.equal(countryFromHeaders(headers({ 'cf-ipcountry': 'T1' })), null);
  assert.equal(countryFromHeaders(headers({ 'cf-ipcountry': 'EGY' })), null);
  assert.equal(countryFromHeaders(headers({})), null);
});

test('reads one cookie out of a Cookie header', () => {
  assert.equal(cookieValue('a=1; display_currency=EGP; b=2', 'display_currency'), 'EGP');
  assert.equal(cookieValue('display_currency=%45GP', 'display_currency'), 'EGP');
  assert.equal(cookieValue('display_currency=', 'display_currency'), null);
  assert.equal(cookieValue('other=EGP', 'display_currency'), null);
  assert.equal(cookieValue(null, 'display_currency'), null);
});
