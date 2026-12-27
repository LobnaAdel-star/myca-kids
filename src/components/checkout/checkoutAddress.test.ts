import assert from 'node:assert/strict';
import test from 'node:test';
// @ts-expect-error Node's type-strip runner requires the explicit TypeScript extension.
import { addressValuesFrom, checkoutPhoneMissing, hasCheckoutPhone, isTabbyGateway, tabbyAddressRequestFields } from './checkoutAddress.ts';

const values = {
  address: '  10 King Fahd Road ',
  city: ' Riyadh ',
  postalCode: ' 12345 ',
};

test('only tabby selects the address section', () => {
  assert.equal(isTabbyGateway('tabby'), true);
  for (const gateway of ['stripe', 'paypal', 'tap', 'null', null, undefined]) {
    assert.equal(isTabbyGateway(gateway), false);
  }
});

test('a non-tabby checkout submits no address fields at all', () => {
  for (const gateway of ['stripe', 'paypal', 'tap', 'null', null, undefined]) {
    assert.deepEqual(tabbyAddressRequestFields(gateway, values), {});
  }
});

test('a tabby checkout submits the three trimmed address fields', () => {
  assert.deepEqual(tabbyAddressRequestFields('tabby', values), {
    address: '10 King Fahd Road',
    city: 'Riyadh',
    postalCode: '12345',
  });
});

test('the address section prefills from the user and blanks when absent', () => {
  assert.deepEqual(addressValuesFrom({ address: 'A', city: 'C', postalCode: 'P' }), {
    address: 'A',
    city: 'C',
    postalCode: 'P',
  });
  assert.deepEqual(addressValuesFrom(null), { address: '', city: '', postalCode: '' });
});

test('a phone is required for a paid checkout but not a complimentary one', () => {
  assert.equal(hasCheckoutPhone({ phone: '+966500000000' }), true);
  assert.equal(hasCheckoutPhone({ phone: '   ' }), false);
  assert.equal(hasCheckoutPhone({ phone: '' }), false);
  assert.equal(hasCheckoutPhone({ phone: null }), false);
  assert.equal(hasCheckoutPhone(null), false);

  assert.equal(checkoutPhoneMissing({ phone: null }, false), true);
  assert.equal(checkoutPhoneMissing({ phone: '' }, false), true);
  assert.equal(checkoutPhoneMissing({ phone: '+966500000000' }, false), false);
  assert.equal(checkoutPhoneMissing({ phone: null }, true), false);
});
