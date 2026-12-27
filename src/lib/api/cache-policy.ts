/**
 * Which responses may be cached by a shared cache (a CDN edge).
 *
 * Every page renders inside the root layout, and that layout reads the session to draw the
 * account menu, so the HTML of a page is never the same for two visitors. A shared cache that
 * keeps one visitor's HTML and hands it to the next serves one student's name, courses and
 * progress to a stranger: that is exactly what happened on the homepage, where a Cloudflare
 * cache rule kept a signed-in render and replayed it to guests.
 *
 * So documents and their RSC payloads are private, always, whoever asked for them. Only real
 * static assets are shared.
 */
export const PRIVATE_HTML_CACHE = 'private, no-store, max-age=0, must-revalidate';

export const PRIVATE_CDN_HEADERS = {
  'Cache-Control': PRIVATE_HTML_CACHE,
  'CDN-Cache-Control': 'private, no-store',
  'Cloudflare-CDN-Cache-Control': 'private, no-store',
  'Surrogate-Control': 'no-store',
} as const;

/** A request for a page or its RSC payload: the things that carry a rendered session. */
export function isSessionRenderedRequest(method: string, headers: Headers, searchParams: URLSearchParams): boolean {
  if (method !== 'GET' && method !== 'HEAD') return false;
  if (searchParams.has('_rsc')) return true;
  const accept = headers.get('accept') ?? '';
  return accept.includes('text/html') || headers.get('sec-fetch-dest') === 'document';
}

/** Append `Cookie` to whatever Vary the framework already set, never replacing it. */
export function withVaryCookie(current: string | null): string {
  const parts = (current ?? '')
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);
  if (!parts.some((part) => part.toLowerCase() === 'cookie')) parts.push('Cookie');
  return parts.join(', ');
}
