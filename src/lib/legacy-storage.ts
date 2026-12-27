/**
 * Keys the previous WordPress/WooCommerce site left in visitors' browsers. Nothing here reads
 * them; they only take space and confuse anyone inspecting storage, so the first visit after this
 * ships removes them and leaves a marker so later visits do no work. A browser that refuses
 * storage writes no marker, so the sweep simply runs again on the next visit.
 */
const LEGACY_STORAGE_KEYS = [
  'wp-settings-3153',
  'wp-settings-time-3153',
  'wc_cart_hash',
  'wc_fragments',
  'wc_cart_created',
  '__paypal_storage__',
  'elementor',
  'filebird',
] as const;

export const LEGACY_CLEANUP_MARKER = 'legacy-storage-cleared';

export function clearLegacyStorage(storage: Pick<Storage, 'getItem' | 'removeItem' | 'setItem'>): void {
  if (storage.getItem(LEGACY_CLEANUP_MARKER) === '1') return;

  for (const key of LEGACY_STORAGE_KEYS) {
    storage.removeItem(key);
  }

  storage.setItem(LEGACY_CLEANUP_MARKER, '1');
}
