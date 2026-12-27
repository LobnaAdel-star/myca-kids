import type { Metadata } from 'next';
import { canonicalUrl } from '@/lib/seo/canonical';
import { kidsPath } from './routing';

// The kids sign-in pages are no more indexable than the grown-up ones.
const AUTH_PATHS = new Set([
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/verify-email',
]);

export function kidsCanonical(path: string): string {
  return canonicalUrl(kidsPath(path));
}

export function kidsPageMetadata(path: string, title: string): Metadata {
  const url = kidsCanonical(path);
  return {
    title,
    alternates: { canonical: url },
    ...(AUTH_PATHS.has(path) ? { robots: { index: false, follow: false } } : {}),
    openGraph: { title, url, type: 'website' },
  };
}
