import assert from 'node:assert/strict';
import test from 'node:test';
import { LEGACY_CLEANUP_MARKER, clearLegacyStorage } from './legacy-storage.ts';

function storageWith(entries: Record<string, string>) {
  const map = new Map(Object.entries(entries));

  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => void map.set(key, value),
    removeItem: (key: string) => void map.delete(key),
    has: (key: string) => map.has(key),
  };
}

test('the leftovers of the old site are removed once', () => {
  const storage = storageWith({ 'wp-settings-3153': 'x', wc_cart_hash: 'y', cart: 'keep-me' });

  clearLegacyStorage(storage);

  assert.equal(storage.has('wp-settings-3153'), false);
  assert.equal(storage.has('wc_cart_hash'), false);
  assert.equal(storage.has('cart'), true);
  assert.equal(storage.getItem(LEGACY_CLEANUP_MARKER), '1');
});

test('a look-alike key from another install is kept', () => {
  const storage = storageWith({ 'wp-settings-999': 'x', 'wp-settings-time-999': 'y' });

  clearLegacyStorage(storage);

  assert.equal(storage.has('wp-settings-999'), true);
  assert.equal(storage.has('wp-settings-time-999'), true);
});

test('a browser that was already cleaned is left alone', () => {
  const storage = storageWith({ [LEGACY_CLEANUP_MARKER]: '1', 'wp-settings-3153': 'x' });

  clearLegacyStorage(storage);

  assert.equal(storage.has('wp-settings-3153'), true);
});
