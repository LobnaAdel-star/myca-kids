import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import {
  browserClaimStore,
  claimMetaPurchase,
  metaPurchaseEvent,
  underTabLock,
  // @ts-expect-error Node's type-strip runner requires the explicit TypeScript extension.
} from './purchaseEvent.ts';

type Globals = { window?: unknown; document?: unknown; navigator?: unknown };
const globals = globalThis as unknown as Globals;

let nextOrderId = 9000;
function freshOrderId(): string {
  nextOrderId += 1;
  return String(nextOrderId);
}

function order(overrides: Record<string, unknown> = {}) {
  return {
    id: 501,
    status: 'completed',
    grantsAccess: true,
    collectedLive: true,
    currency: 'USD',
    totalMinor: 43200,
    totalExponent: 2,
    items: [
      { id: 1, courseId: 53, bundleId: null, bootcampId: null, quantity: 1 },
      { id: 2, courseId: null, bundleId: null, bootcampId: 9, quantity: 1 },
    ],
    ...overrides,
  } as never;
}

function sharedStore(initial: string[] = []) {
  const keys = new Set(initial);
  return {
    keys,
    has: (key: string) => keys.has(key),
    mark: (key: string) => void keys.add(key),
  };
}

afterEach(() => {
  delete globals.window;
  delete globals.document;
  Object.defineProperty(globalThis, 'navigator', { value: undefined, configurable: true, writable: true });
});

test('a paid order carries the charged amount, its currency and the order id as the event id', () => {
  assert.deepEqual(metaPurchaseEvent(order()), {
    eventID: '501',
    params: {
      value: 432,
      currency: 'USD',
      content_type: 'product',
      content_ids: ['53', '9'],
      contents: [
        { id: '53', quantity: 1 },
        { id: '9', quantity: 1 },
      ],
      num_items: 2,
    },
  });
});

test('the value follows the charged currency exponent, not a fixed two decimals', () => {
  const kwd = metaPurchaseEvent(order({ currency: 'kwd', totalMinor: 12345, totalExponent: 3 }));
  assert.equal(kwd?.params.value, 12.345);
  assert.equal(kwd?.params.currency, 'KWD');
  const jpy = metaPurchaseEvent(order({ currency: 'JPY', totalMinor: 5000, totalExponent: 0 }));
  assert.equal(jpy?.params.value, 5000);
});

test('a bundle line and a line whose product is gone keep a stable content id', () => {
  const event = metaPurchaseEvent(
    order({
      items: [
        { id: 7, courseId: null, bundleId: 4, bootcampId: null, quantity: 1 },
        { id: 8, courseId: null, bundleId: null, bootcampId: null, quantity: 2 },
      ],
    }),
  );
  assert.deepEqual(event?.params.content_ids, ['4', '8']);
  assert.equal(event?.params.num_items, 3);
});

test('an order the server has not confirmed as paid is never a purchase', () => {
  for (const status of ['pending', 'draft', 'failed', 'cancelled', 'suspended', 'refunded']) {
    assert.equal(metaPurchaseEvent(order({ status, grantsAccess: false })), null, status);
  }
});

test('a completed order paid only in sandbox is never a purchase', () => {
  assert.equal(metaPurchaseEvent(order({ collectedLive: false })), null);
});

test('a completed or processing order with no gateway payment (admin, MCP, imported) is never a purchase', () => {
  for (const status of ['completed', 'processing']) {
    assert.equal(metaPurchaseEvent(order({ status, grantsAccess: true, collectedLive: false })), null, status);
  }
});

test('a live paid order is a purchase whether it is completed or processing', () => {
  for (const status of ['completed', 'processing']) {
    assert.equal(metaPurchaseEvent(order({ status }))?.eventID, '501', status);
  }
});

test('a live payment does not make an order that grants no access a purchase', () => {
  assert.equal(metaPurchaseEvent(order({ status: 'refunded', grantsAccess: false, collectedLive: true })), null);
});

test('a zero-charge order is never a purchase', () => {
  assert.equal(metaPurchaseEvent(order({ totalMinor: 0 })), null);
  assert.equal(metaPurchaseEvent(order({ totalMinor: -100 })), null);
});

test('an order without an id or a currency is never a purchase', () => {
  assert.equal(metaPurchaseEvent(order({ id: '' })), null);
  assert.equal(metaPurchaseEvent(order({ id: null })), null);
  assert.equal(metaPurchaseEvent(order({ currency: '' })), null);
});

test('the polling screen claims an order once, however often it re-renders', () => {
  const id = freshOrderId();
  const store = sharedStore();
  assert.equal(claimMetaPurchase(id, store), true);
  assert.equal(claimMetaPurchase(id, store), false);
  assert.equal(claimMetaPurchase(id, store), false);
});

test('a reload, a reopened link, back/forward or another tab finds the stored claim and sends nothing', () => {
  const id = freshOrderId();
  const store = sharedStore([`lms:meta-pixel:purchase:${id}`]);
  assert.equal(claimMetaPurchase(id, store), false);
});

test('each order is claimed on its own', () => {
  const store = sharedStore();
  assert.equal(claimMetaPurchase(freshOrderId(), store), true);
  assert.equal(claimMetaPurchase(freshOrderId(), store), true);
});

function fakeBrowser(storage: 'working' | 'throwing') {
  const items = new Map<string, string>();
  let cookies: string[] = [];
  globals.window = {
    location: { protocol: 'https:' },
    localStorage: {
      getItem: (key: string) => {
        if (storage === 'throwing') throw new Error('SecurityError');
        return items.get(key) ?? null;
      },
      setItem: (key: string, value: string) => {
        if (storage === 'throwing') throw new Error('QuotaExceededError');
        items.set(key, value);
      },
    },
  };
  globals.document = {
    get cookie() {
      return cookies.map((cookie) => cookie.split(';')[0]).join('; ');
    },
    set cookie(value: string) {
      const name = value.split('=')[0];
      cookies = [...cookies.filter((cookie) => !cookie.startsWith(`${name}=`)), value];
    },
  };
  return { items, cookies: () => cookies };
}

test('the browser store records a claim in localStorage and in a checkout-scoped cookie', () => {
  const browser = fakeBrowser('working');
  const store = browserClaimStore();
  const key = 'lms:meta-pixel:purchase:77';
  assert.equal(store.has(key), false);
  store.mark(key);
  assert.ok(browser.items.has(key));
  assert.match(browser.cookies()[0], /^lms_mp_purchase_77=1; Max-Age=\d+; Path=\/checkout; SameSite=Lax; Secure$/);
  assert.equal(store.has(key), true);
});

test('with localStorage blocked the cookie still stops a second send after a reload', () => {
  fakeBrowser('throwing');
  const key = 'lms:meta-pixel:purchase:78';
  browserClaimStore().mark(key);
  assert.equal(browserClaimStore().has(key), true);
});

test('a claim survives localStorage being cleared while the cookie remains', () => {
  const browser = fakeBrowser('working');
  const key = 'lms:meta-pixel:purchase:79';
  browserClaimStore().mark(key);
  browser.items.clear();
  assert.equal(browserClaimStore().has(key), true);
});

test('the cookie name cannot be broken out of by the order id', () => {
  const browser = fakeBrowser('working');
  browserClaimStore().mark('lms:meta-pixel:purchase:1; Path=/; x=y');
  assert.match(browser.cookies()[0], /^lms_mp_purchase_1Pathxy=1;/);
});

test('the claim runs inside a per-order Web Lock when the browser has one', async () => {
  const names: string[] = [];
  Object.defineProperty(globalThis, 'navigator', {
    value: {
      locks: {
        request: async (name: string, callback: () => void) => {
          names.push(name);
          callback();
        },
      },
    },
    configurable: true,
    writable: true,
  });
  let ran = 0;
  underTabLock('501', () => void (ran += 1));
  await Promise.resolve();
  assert.deepEqual(names, ['lms:meta-pixel:purchase:501']);
  assert.equal(ran, 1);
});

test('without Web Locks the claim runs immediately', () => {
  Object.defineProperty(globalThis, 'navigator', { value: undefined, configurable: true, writable: true });
  let ran = 0;
  underTabLock('502', () => void (ran += 1));
  assert.equal(ran, 1);
});
