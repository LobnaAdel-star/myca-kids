import { attributionFromUrl, readAttribution, UTM_KEYS } from '@/lib/cart/attribution';

const META_KEYS = [...UTM_KEYS, 'gclid', 'fbclid'] as const;

export function collectMeta(): Record<string, string> {
  const meta: Record<string, string> = {};
  if (typeof document !== 'undefined' && document.referrer) meta.referrer = document.referrer;
  if (typeof window !== 'undefined') {
    meta.landing_page = window.location.pathname;
    const current = attributionFromUrl(window.location.search);
    const source = META_KEYS.some((key) => current[key]) ? current : readAttribution() ?? {};
    for (const key of META_KEYS) {
      const value = source[key];
      if (value) meta[key] = value;
    }
  }
  return meta;
}
