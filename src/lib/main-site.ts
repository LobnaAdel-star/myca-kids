export const MAIN_SITE_URL = (
  process.env.NEXT_PUBLIC_MAIN_SITE_URL || 'https://www.my-communication.com'
).replace(/\/+$/, '');

export const MAIN_SITE_PATHS = [
  '/privacy',
  '/terms',
  '/common-questions',
  '/about-my-communication',
  '/certificates',
  '/certificates/:certKey',
  '/certificates-authentication',
  '/profile/:path*',
  '/bootcamps/:path*',
  '/booklets/:path*',
  '/bundles/:path*',
  '/instructors/:path*',
  '/verify',
];

const MAIN_SITE_PATTERNS = MAIN_SITE_PATHS.map(
  (source) => new RegExp(`^${source.replace('/:path*', '(?:/.*)?').replace(/:\w+/, '[^/]+')}$`),
);

export function isMainSitePath(pathname: string): boolean {
  return MAIN_SITE_PATTERNS.some((pattern) => pattern.test(pathname));
}

export function mainSiteHref(href: string): string {
  return href.startsWith('/') && !href.startsWith('//') ? `${MAIN_SITE_URL}${href}` : href;
}
