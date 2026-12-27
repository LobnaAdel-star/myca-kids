import assert from 'node:assert/strict';
import test from 'node:test';
// @ts-expect-error Node's type-strip runner requires the explicit TypeScript extension.
import { WITHIN_TOTAL_LABEL, chargedBreakdown, chargedPrice, isCurrencyConverted } from './currencyDisplay.ts';

test('flags every base/charged currency pair whose figures must not be mixed on screen', () => {
  for (const [base, charged] of [
    ['USD', 'SAR'],
    ['USD', 'EGP'],
    ['SAR', 'USD'],
    ['USD', 'KWD'],
  ] as const) {
    assert.equal(isCurrencyConverted(base, charged), true, `${base} vs ${charged}`);
  }
});

test('keeps the ordinary line/subtotal/discount display when base and charged match', () => {
  for (const [base, charged] of [
    ['USD', 'USD'],
    ['usd', 'USD'],
    [' USD ', 'usd'],
    ['SAR', 'SAR'],
  ] as const) {
    assert.equal(isCurrencyConverted(base, charged), false, `${base} vs ${charged}`);
  }
});

test('the stand-in for a suppressed line price is non-monetary copy', () => {
  assert.equal(WITHIN_TOTAL_LABEL, 'ضمن الإجمالي');
  assert.doesNotMatch(WITHIN_TOTAL_LABEL, /[0-9]/);
});

const egpQuote = {
  base: { exponent: 2, subtotalMinor: 79900 },
  charged: { currency: 'EGP', exponent: 2, totalMinor: 2712605, exchangeRate: 48.5 },
};

test('shows each converted line in the charged currency at the quoted rate', () => {
  assert.equal(chargedPrice(egpQuote, 19900), '9,651.50 EGP');
  assert.equal(chargedPrice(egpQuote, 7500), '3,637.50 EGP');
});

test('converted subtotal minus discount equals the charged total', () => {
  assert.deepEqual(chargedBreakdown(egpQuote), { subtotal: '38,751.50 EGP', discount: '11,625.45 EGP' });
});

test('converts across currencies with different minor-unit exponents', () => {
  const kwd = { base: { exponent: 2, subtotalMinor: 1000 }, charged: { currency: 'KWD', exponent: 3, totalMinor: 3070, exchangeRate: 0.307 } };
  assert.equal(chargedPrice(kwd, 1000), '3.070 KWD');
});
