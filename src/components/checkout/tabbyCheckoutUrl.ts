export function trustedTabbyCheckoutUrl(value: string): URL | null {
  let url: URL;

  try {
    url = new URL(value);
  } catch {
    return null;
  }

  const host = url.hostname.toLowerCase();
  const trustedHost = host === 'checkout.tabby.ai' || host === 'checkout.tabby.sa';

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