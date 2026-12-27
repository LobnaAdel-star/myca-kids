import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
// @ts-expect-error Node's type-strip runner requires the explicit TypeScript extension.
import { analyticsEnabled, claimOnce, pushEvent } from './dataLayer.ts';

type Globals = { window?: { dataLayer?: unknown[]; localStorage?: unknown } };
const globals = globalThis as unknown as Globals;

beforeEach(() => {
  globals.window = {};
});

afterEach(() => {
  delete globals.window;
  delete process.env.NEXT_PUBLIC_GTM_ID;
});

test('an unset or blank container id sends nothing and creates no dataLayer', () => {
  for (const id of [undefined, '', '   ']) {
    if (id === undefined) delete process.env.NEXT_PUBLIC_GTM_ID;
    else process.env.NEXT_PUBLIC_GTM_ID = id;
    pushEvent('generate_lead', { form_name: 'contact' });
    assert.equal(analyticsEnabled(), false);
    assert.equal(globals.window?.dataLayer, undefined);
  }
});

test('a configured container receives each event once, as sent', () => {
  process.env.NEXT_PUBLIC_GTM_ID = 'unit-test-container';
  pushEvent('generate_lead', { form_name: 'contact', lead_id: 'LEAD-1', value: 0, currency: 'USD' });
  assert.deepEqual(globals.window?.dataLayer, [
    { event: 'generate_lead', form_name: 'contact', lead_id: 'LEAD-1', value: 0, currency: 'USD' },
  ]);
});

test('ecommerce payloads clear the previous ecommerce object first', () => {
  process.env.NEXT_PUBLIC_GTM_ID = 'unit-test-container';
  pushEvent('purchase', { ecommerce: { value: 1 } });
  assert.deepEqual(globals.window?.dataLayer, [{ ecommerce: null }, { event: 'purchase', ecommerce: { value: 1 } }]);
});

function memoryStorage(initial: Record<string, string> = {}) {
  const items = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
    removeItem: (key: string) => void items.delete(key),
  };
}

test('an event token is claimed once and every later claim is refused', () => {
  globals.window = { localStorage: memoryStorage() };
  assert.equal(claimOnce('purchase:claim-once'), true);
  assert.equal(claimOnce('purchase:claim-once'), false);
  assert.equal(claimOnce('purchase:another-order'), true);
});

test('a token stored by an earlier page load is refused', () => {
  globals.window = { localStorage: memoryStorage({ 'lms:analytics:once:purchase:stored-order': '1' }) };
  assert.equal(claimOnce('purchase:stored-order'), false);
});

test('without usable storage a token is still claimed only once per page', () => {
  globals.window = {
    localStorage: {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
    },
  };
  assert.equal(claimOnce('purchase:no-storage'), true);
  assert.equal(claimOnce('purchase:no-storage'), false);
});
