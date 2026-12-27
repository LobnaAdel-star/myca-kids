import assert from 'node:assert/strict';
import test from 'node:test';
// @ts-expect-error Node's type-strip runner requires the explicit TypeScript extension.
import { LEAD_SAVED_KEY, REGISTRATION_ACK_KEY, SIGNUP_PREFILL_KEY, TRACE_TTL_MS, clearRegistrationAck, clearRegistrationTraces, clearSignupPrefill, hasLeadSaved, markLeadSaved, readRegistrationAck, readSignupPrefill, writeRegistrationAck, writeSignupPrefill, type SessionStore } from './signupPrefill.ts';

function memoryStore(): SessionStore & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value);
    },
    removeItem: (key) => {
      data.delete(key);
    },
  };
}

const brokenStore: SessionStore = {
  getItem: () => {
    throw new Error('denied');
  },
  setItem: () => {
    throw new Error('denied');
  },
  removeItem: () => {
    throw new Error('denied');
  },
};

const prefill = { firstName: 'منى', lastName: 'أحمد', email: 'mona@example.com', phone: '+966500000000' };
const now = 1_000_000;

test('a prefill round-trips within its lifetime and expires after thirty minutes', () => {
  const store = memoryStore();
  assert.equal(writeSignupPrefill(store, prefill, now), true);
  assert.deepEqual(readSignupPrefill(store, now + TRACE_TTL_MS - 1), prefill);
  assert.equal(readSignupPrefill(store, now + TRACE_TTL_MS), null);
  assert.equal(store.data.has(SIGNUP_PREFILL_KEY), false);
});

test('a prefill over one kilobyte is not stored', () => {
  const store = memoryStore();
  assert.equal(writeSignupPrefill(store, { ...prefill, lastName: 'ب'.repeat(600) }, now), false);
  assert.equal(store.data.size, 0);
});

test('corrupt, foreign-version or malformed entries are dropped', () => {
  const store = memoryStore();
  store.setItem(SIGNUP_PREFILL_KEY, '{nope');
  assert.equal(readSignupPrefill(store, now), null);
  assert.equal(store.data.has(SIGNUP_PREFILL_KEY), false);
  store.setItem(SIGNUP_PREFILL_KEY, JSON.stringify({ v: 2, ...prefill, exp: now + 1 }));
  assert.equal(readSignupPrefill(store, now), null);
  store.setItem(SIGNUP_PREFILL_KEY, JSON.stringify({ v: 1, ...prefill, email: 7, exp: now + 1 }));
  assert.equal(readSignupPrefill(store, now), null);
  assert.equal(store.data.has(SIGNUP_PREFILL_KEY), false);
});

test('an unavailable or throwing store never throws', () => {
  assert.equal(writeSignupPrefill(null, prefill, now), false);
  assert.equal(readSignupPrefill(null, now), null);
  assert.equal(writeSignupPrefill(brokenStore, prefill, now), false);
  assert.equal(readSignupPrefill(brokenStore, now), null);
  assert.equal(readRegistrationAck(brokenStore, now), null);
  assert.equal(hasLeadSaved(brokenStore, 'slug', now), false);
  assert.doesNotThrow(() => clearRegistrationTraces(brokenStore));
});

test('the acknowledgement is read until cleared and rejects unknown values', () => {
  const store = memoryStore();
  writeRegistrationAck(store, 'already_received', now);
  assert.equal(readRegistrationAck(store, now), 'already_received');
  clearRegistrationAck(store);
  assert.equal(readRegistrationAck(store, now), null);
  store.setItem(REGISTRATION_ACK_KEY, JSON.stringify({ v: 1, ack: 'other', exp: now + 1 }));
  assert.equal(readRegistrationAck(store, now), null);
});

test('the saved-lead marker matches only its own bootcamp', () => {
  const store = memoryStore();
  markLeadSaved(store, 'telecom', now);
  assert.equal(hasLeadSaved(store, 'telecom', now), true);
  assert.equal(hasLeadSaved(store, 'other', now), false);
  assert.equal(hasLeadSaved(store, 'telecom', now + TRACE_TTL_MS), false);
});

test('clearing the prefill keeps the marker and acknowledgement; clearing traces removes all', () => {
  const store = memoryStore();
  writeSignupPrefill(store, prefill, now);
  writeRegistrationAck(store, 'received', now);
  markLeadSaved(store, 'telecom', now);
  clearSignupPrefill(store);
  assert.deepEqual([...store.data.keys()].sort(), [LEAD_SAVED_KEY, REGISTRATION_ACK_KEY].sort());
  clearRegistrationTraces(store);
  assert.equal(store.data.size, 0);
});
