export function trustedTapCheckoutUrl(value: string): URL | null {
  let url: URL;

  try {
    url = new URL(value);
  } catch {
    return null;
  }

  const host = url.hostname.toLowerCase();
  const trustedHost = host === 'tap.company' || host.endsWith('.tap.company');

  if (
    url.protocol !== 'https:' ||
    url.username !== '' ||
    url.password !== '' ||
    (url.port !== '' && url.port !== '443') ||
    !trustedHost
  ) {
    return null;
  }

  return url;
}
