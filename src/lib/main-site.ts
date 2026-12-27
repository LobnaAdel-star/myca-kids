export const MAIN_SITE_URL = (
  process.env.NEXT_PUBLIC_MAIN_SITE_URL || 'https://www.my-communication.com'
).replace(/\/+$/, '');

export const MAIN_SITE_PATHS = [
  '/privacy',
  '/terms',
  '/common-questions',
  '/about-my-communication',
  '/certificates',
  '/certificates-authentication',
  '/profile/:path*',
  '/bootcamps/:path*',
  '/booklets/:path*',
  '/bundles/:path*',
  '/instructors/:path*',
];

export function isMainSitePath(pathname: string): boolean {
  return MAIN_SITE_PATHS.some((source) => {
    const base = source.replace('/:path*', '');
    return pathname === base || (source !== base && pathname.startsWith(`${base}/`));
  });
}

export function mainSiteHref(href: string): string {
  return href.startsWith('/') && !href.startsWith('//') ? `${MAIN_SITE_URL}${href}` : href;
}
