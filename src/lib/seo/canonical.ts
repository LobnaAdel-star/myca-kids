export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://www.my-communication.com').replace(
  /\/$/,
  '',
);

/** The one URL a page is indexed under: its path on the site origin, no query, no fragment. */
export function canonicalUrl(pathname: string): string {
  const path = (pathname.startsWith('/') ? pathname : `/${pathname}`)
    .split(/[?#]/)[0]
    .replace(/\/+$/, '');
  return path === '' ? SITE_URL : `${SITE_URL}${path}`;
}
