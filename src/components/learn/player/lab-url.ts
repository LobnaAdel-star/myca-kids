const DEFAULT_SITE_URL = 'https://my-communication.com';

export function isInteractiveLabUrl(
  url: string | null | undefined,
  siteUrl: string = process.env.NEXT_PUBLIC_SITE_URL || DEFAULT_SITE_URL,
): boolean {
  if (!url) return false;
  const host = new URL(siteUrl).hostname.replace(/^www\./, '');
  let parsed: URL;
  try {
    parsed = new URL(url, `https://${host}`);
  } catch {
    return false;
  }
  return (parsed.protocol === 'https:' || parsed.protocol === 'http:')
    && (parsed.hostname === host || parsed.hostname === `www.${host}`)
    && parsed.pathname.startsWith('/labs/');
}
