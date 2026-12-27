const LAB_ROOT = '/labs/';

const bareHost = (url: string): string => new URL(url).hostname.replace(/^www\./, '');

export function labPath(url: string | null | undefined, siteUrls: readonly [string, ...string[]]): string | null {
  if (!url || !URL.canParse(url, siteUrls[0])) return null;

  const { protocol, hostname, href, pathname, search, hash } = new URL(url, siteUrls[0]);
  const isWeb = protocol === 'https:' || protocol === 'http:';
  if (!isWeb || !hostname || !pathname.startsWith(LAB_ROOT)) return null;

  return siteUrls.some((site) => bareHost(site) === bareHost(href)) ? `${pathname}${search}${hash}` : null;
}
