import assert from 'node:assert/strict';
import { test } from 'node:test';

// @ts-expect-error Node's type-strip runner requires the explicit TypeScript extension.
import { TABBY_COPY, tabbyRejectionMessage } from '../../lib/api/tabbyCopy.ts';
// @ts-expect-error Node's type-strip runner requires the explicit TypeScript extension.
import { marketPhone, marketPhoneStanding, paymentMethodName, tabbyDefaultCurrency, tabbyMarket, tabbyPreScoring, tabbySnippetKeys, tabbyStoreFor, withTabbyStoreRules } from './tabbyStore.ts';

const gateway = (name: string, label: string, currencies: string[]) => ({ name, label, currencies });
const tap = gateway('tap', 'Tap secure checkout', ['SAR', 'AED', 'USD']);
const saudi = gateway('tabby', 'Pay later with Tabby (KSA)', ['SAR']);
const emirates = gateway('tabbyae', 'Pay later with Tabby (UAE)', ['AED']);
const stores = [tap, saudi, emirates];

const names = (methods: Array<{ name: string }>): string[] => methods.map((method: { name: string }) => method.name);

test('riyals show only the Saudi store and dirhams only the Emirates store, under the approved name', () => {
  assert.deepEqual(withTabbyStoreRules(stores, 'SAR', TABBY_COPY.en.methodLabel), [tap, { ...saudi, label: 'Pay later with Tabby' }]);
  assert.deepEqual(withTabbyStoreRules(stores, 'AED', TABBY_COPY.ar.methodLabel), [tap, { ...emirates, label: 'ادفع لاحقًا مع تابي' }]);
  assert.deepEqual(names(withTabbyStoreRules(stores, 'sar', TABBY_COPY.en.methodLabel)), ['tap', 'tabby']);
});

test('no Tabby store is offered in any other currency', () => {
  for (const currency of ['USD', 'EUR', 'GBP', 'EGP', 'toString', '', null, undefined]) {
    assert.deepEqual(withTabbyStoreRules(stores, currency, TABBY_COPY.en.methodLabel), [tap], String(currency));
  }
});

test('a lone Tabby store appears only in its own currency', () => {
  assert.deepEqual(names(withTabbyStoreRules([tap, emirates], 'SAR', TABBY_COPY.en.methodLabel)), ['tap']);
  assert.deepEqual(names(withTabbyStoreRules([tap, saudi], 'AED', TABBY_COPY.en.methodLabel)), ['tap']);
  assert.equal(tabbyStoreFor([tap, saudi], 'SAR'), saudi);
  assert.equal(tabbyStoreFor([tap, saudi], 'USD'), null);
});

test('each market keeps its own dialling code and checkout host', () => {
  assert.deepEqual(tabbyMarket('SAR'), { currency: 'SAR', diallingCode: '966', country: 'sa', scriptHost: 'checkout.tabby.sa' });
  assert.deepEqual(tabbyMarket('aed'), { currency: 'AED', diallingCode: '971', country: 'ae', scriptHost: 'checkout.tabby.ai' });
  for (const currency of ['USD', 'toString', '__proto__', '', null, undefined]) {
    assert.equal(tabbyMarket(currency), null, String(currency));
  }
});

test('a phone is written in the international form of the checkout market', () => {
  assert.equal(marketPhone('0501234567', 'SAR'), '+966501234567');
  assert.equal(marketPhone('0501234567', 'AED'), '+971501234567');
  for (const phone of ['00966501234567', '+966 50 123 4567', '+966-(50)-123.4567', '+9660501234567', ' 050 123 4567 ']) {
    assert.equal(marketPhone(phone, 'SAR'), '+966501234567', phone);
  }
  for (const phone of ['+0501234567', '+050 123 4567', '+00966501234567']) {
    assert.equal(marketPhone(phone, 'SAR'), '+966501234567', phone);
  }
  assert.equal(marketPhone('+0501234567', 'AED'), '+971501234567');
  assert.equal(marketPhone('+01012345678', 'SAR'), '+01012345678');
  assert.equal(marketPhone('+971501234567', 'SAR'), '+971501234567');
  assert.equal(marketPhone('050 123 4567', 'USD'), '0501234567');
  assert.equal(marketPhone('05', 'SAR'), '05');
  assert.equal(marketPhone(null, 'SAR'), '');
});

test('the phone is local, foreign or not yet complete for the checkout market', () => {
  assert.equal(marketPhoneStanding('+966501234567', 'SAR'), 'local');
  assert.equal(marketPhoneStanding('0501234567', 'SAR'), 'local');
  assert.equal(marketPhoneStanding('+0501234567', 'SAR'), 'local');
  assert.equal(marketPhoneStanding('+971501234567', 'AED'), 'local');
  assert.equal(marketPhoneStanding('+97143216789', 'AED'), 'local');
  for (const phone of ['', null, '+', '+966', '+96650', '+9665012345678', '0501']) {
    assert.equal(marketPhoneStanding(phone, 'SAR'), 'incomplete', String(phone));
  }
  assert.equal(marketPhoneStanding('+971501234567', 'SAR'), 'foreign');
  assert.equal(marketPhoneStanding('+966501234567', 'AED'), 'foreign');
  assert.equal(marketPhoneStanding('+447700900123', 'SAR'), 'foreign');
});

test('pre-scoring waits for a Tabby store and a complete phone', () => {
  const nothing = { offered: false, checking: false, rejectionCode: null };
  assert.deepEqual(tabbyPreScoring(false, 'local', true, { eligible: false, code: 'tabby_not_available' }), nothing);
  assert.deepEqual(tabbyPreScoring(true, 'incomplete', false, undefined), nothing);
});

test('a phone from another country cannot use the store of this currency', () => {
  assert.deepEqual(tabbyPreScoring(true, 'foreign', false, undefined), { offered: false, checking: false, rejectionCode: 'tabby_unavailable' });
});

test('Tabby stays unavailable while pre-scoring runs and after a rejection', () => {
  assert.deepEqual(tabbyPreScoring(true, 'local', true, undefined), { offered: false, checking: true, rejectionCode: null });
  assert.deepEqual(tabbyPreScoring(true, 'local', false, { eligible: false, code: 'tabby_amount_too_high' }), { offered: false, checking: false, rejectionCode: 'tabby_amount_too_high' });
  assert.deepEqual(tabbyPreScoring(true, 'local', false, { eligible: false, code: null }), { offered: false, checking: false, rejectionCode: 'tabby_not_available' });
});

test('Tabby is offered once pre-scoring approves or cannot answer', () => {
  assert.deepEqual(tabbyPreScoring(true, 'local', false, { eligible: true, code: null }), { offered: true, checking: false, rejectionCode: null });
  assert.deepEqual(tabbyPreScoring(true, 'local', false, undefined), { offered: true, checking: false, rejectionCode: null });
});

const gulfBuyer = {
  gateways: stores,
  phone: '+971501234567',
  displayCurrency: 'GBP',
  currencyWasChosen: false,
  pricedCurrencies: ['GBP', 'USD', 'aed', 'SAR'],
};

test('a Gulf buyer who never chose a currency checks out in the currency of their Tabby store', () => {
  assert.equal(tabbyDefaultCurrency(gulfBuyer), 'AED');
  assert.equal(tabbyDefaultCurrency({ ...gulfBuyer, displayCurrency: 'USD' }), 'AED');
  assert.equal(tabbyDefaultCurrency({ ...gulfBuyer, phone: '+966501234567' }), 'SAR');
  assert.equal(tabbyDefaultCurrency({ ...gulfBuyer, phone: '00966 50 123 4567' }), 'SAR');
});

test('the Tabby currency default never overrides a chosen or already served currency', () => {
  assert.equal(tabbyDefaultCurrency({ ...gulfBuyer, currencyWasChosen: true }), null);
  assert.equal(tabbyDefaultCurrency({ ...gulfBuyer, displayCurrency: 'AED' }), null);
  assert.equal(tabbyDefaultCurrency({ ...gulfBuyer, displayCurrency: 'SAR' }), null);
  assert.equal(tabbyDefaultCurrency({ ...gulfBuyer, displayCurrency: 'SAR', gateways: [tap, emirates] }), 'AED');
});

test('the Tabby currency default needs a full international number, a store and a price', () => {
  for (const phone of [null, '', '0501234567', '+447700900123', '+97150']) {
    assert.equal(tabbyDefaultCurrency({ ...gulfBuyer, phone }), null, String(phone));
  }
  assert.equal(tabbyDefaultCurrency({ ...gulfBuyer, gateways: [tap, saudi] }), null);
  assert.equal(tabbyDefaultCurrency({ ...gulfBuyer, pricedCurrencies: ['GBP', 'USD'] }), null);
});

test('a paid order shows the approved Tabby name for both stores and every other method keeps its stored title', () => {
  assert.equal(paymentMethodName('tabbyae', 'Pay later with Tabby (UAE)', TABBY_COPY.ar.methodLabel), 'ادفع لاحقًا مع تابي');
  assert.equal(paymentMethodName('tabby', 'Pay later with Tabby (KSA)', TABBY_COPY.ar.methodLabel), 'ادفع لاحقًا مع تابي');
  assert.equal(paymentMethodName('tabby', null, TABBY_COPY.en.methodLabel), 'Pay later with Tabby');
  for (const [name, title] of [['stripe', 'Card (Stripe)'], ['paypal', 'PayPal / Card'], ['tap', 'Tap secure checkout'], ['null', 'Test gateway (no network)'], [null, 'Complimentary coupon']] as const) {
    assert.equal(paymentMethodName(name, title, TABBY_COPY.ar.methodLabel), title);
  }
  assert.equal(paymentMethodName('stripe', null, TABBY_COPY.ar.methodLabel), null);
});

const keyedStore = (name: string, currencies: string[], config: Record<string, unknown>) => ({ name, currencies, config });
const keyedStores = [
  keyedStore('tap', ['SAR', 'AED'], { public_key: 'pk_tap', merchant_code: 'tap' }),
  keyedStore('tabby', ['SAR'], { public_key: 'pk_test_sa', merchant_code: 'merchant-sa' }),
  keyedStore('tabbyae', ['AED'], { public_key: 'pk_test_ae', merchant_code: 'merchant-ae' }),
];

test('the snippet uses the keys and checkout host of the store that serves the currency', () => {
  assert.deepEqual(tabbySnippetKeys(keyedStores, 'SAR'), { publicKey: 'pk_test_sa', merchantCode: 'merchant-sa', scriptHost: 'checkout.tabby.sa' });
  assert.deepEqual(tabbySnippetKeys(keyedStores, 'AED'), { publicKey: 'pk_test_ae', merchantCode: 'merchant-ae', scriptHost: 'checkout.tabby.ai' });
  assert.equal(tabbySnippetKeys(keyedStores, 'USD'), null);
});

test('no snippet is drawn without both the public key and the merchant code', () => {
  assert.equal(tabbySnippetKeys([keyedStore('tabbyae', ['AED'], {})], 'AED'), null);
  assert.equal(tabbySnippetKeys([keyedStore('tabbyae', ['AED'], { public_key: 'pk_test_ae' })], 'AED'), null);
  assert.equal(tabbySnippetKeys([keyedStore('tabbyae', ['AED'], { public_key: '', merchant_code: 'merchant-ae' })], 'AED'), null);
  assert.equal(tabbySnippetKeys([keyedStore('tabby', ['SAR'], { public_key: 'pk_test_sa', merchant_code: 7 })], 'SAR'), null);
  assert.equal(tabbySnippetKeys([], 'SAR'), null);
});

test('the phone hints name the dialling code of each Tabby market', () => {
  for (const locale of ['ar', 'en'] as const) {
    assert.match(TABBY_COPY[locale].phone.tabbyHints.SAR, /\+966/);
    assert.match(TABBY_COPY[locale].phone.tabbyHints.AED, /\+971/);
  }
});

test('each known rejection has its approved message in both languages', () => {
  assert.equal(
    tabbyRejectionMessage('tabby_not_available', 'en'),
    'Sorry, Tabby is unable to approve this purchase. Please use an alternative payment method for your order.',
  );
  assert.equal(tabbyRejectionMessage('tabby_not_available', 'ar'), 'نأسف، تابي غير قادرة على الموافقة على هذه العملية. الرجاء استخدام طريقة دفع أخرى.');
  assert.equal(
    tabbyRejectionMessage('tabby_amount_too_high', 'en'),
    'This purchase is above your current spending limit with Tabby, try a smaller cart or use another payment method',
  );
  assert.equal(
    tabbyRejectionMessage('tabby_amount_too_high', 'ar'),
    'قيمة الطلب تفوق الحد الأقصى المسموح به حاليًا مع تابي. يُرجى تخفيض قيمة السلة أو استخدام وسيلة دفع أخرى.',
  );
});

test('the amount-too-low rejection has its approved message in both languages', () => {
  assert.equal(
    tabbyRejectionMessage('tabby_amount_too_low', 'en'),
    'The purchase amount is below the minimum amount required to use Tabby, try adding more items or use another payment method',
  );
  assert.equal(
    tabbyRejectionMessage('tabby_amount_too_low', 'ar'),
    'قيمة الطلب أقل من الحد الأدنى المطلوب لاستخدام خدمة تابي. يُرجى زيادة قيمة الطلب أو استخدام وسيلة دفع أخرى.',
  );
});

test('a code that is not a Tabby rejection has no Tabby message', () => {
  for (const code of ['gateway_rejected', 'toString', '', null, undefined]) {
    assert.equal(tabbyRejectionMessage(code, 'ar'), null);
  }
});

test('cancelling and failing at Tabby carry different approved messages', () => {
  assert.equal(TABBY_COPY.en.returns.cancelled.body, 'You aborted the payment. Please retry or choose another payment method.');
  assert.equal(TABBY_COPY.ar.returns.cancelled.body, 'لقد ألغيت الدفعة. فضلاً حاول مجددًا أو اختر طريقة دفع أخرى.');
  assert.equal(
    TABBY_COPY.en.returns.failed.body,
    'Sorry, Tabby is unable to approve this purchase. Please use an alternative payment method for your order.',
  );
  assert.equal(TABBY_COPY.ar.returns.failed.body, 'نأسف، تابي غير قادرة على الموافقة على هذه العملية. الرجاء استخدام طريقة دفع أخرى.');
});
