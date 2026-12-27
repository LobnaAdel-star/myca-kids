const DEFAULT_API_URL = 'http://127.0.0.1:8011/api/v1';

export function publicApiUrl(): string {
  return process.env.NEXT_PUBLIC_API_URL?.trim() || DEFAULT_API_URL;
}

export function publicApiOrigin(base: string = publicApiUrl()): string | null {
  try {
    return new URL(base).origin;
  } catch {
    return null;
  }
}

export function apiAssetUrl(path: string, base: string = publicApiUrl()): string {
  const url = new URL(path, base);
  if (!path.startsWith('/') || url.origin !== new URL(base).origin) {
    throw new TypeError('API asset path must be absolute on the API origin');
  }
  return url.href;
}
