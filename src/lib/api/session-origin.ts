/**
 * A request that another site caused. Browsers send `Sec-Fetch-Site` and `Origin` on a cross-site
 * POST, so a page the visitor did not ask for cannot make this app start, replace or end their
 * session — the reason the BFF already refuses those.
 */
export function isCrossSite(headers: Headers): boolean {
  const site = headers.get('sec-fetch-site');
  if (site && site !== 'same-origin' && site !== 'none') return true;

  const origin = headers.get('origin');
  if (!origin) return false;

  const host = headers.get('host');
  if (!host) return true;

  try {
    return new URL(origin).host !== host;
  } catch {
    return true;
  }
}

/**
 * A body that is not JSON. `request.json()` parses whatever it is given, so a plain form post with
 * a `text/plain` body carrying JSON would otherwise be accepted — the shape a cross-site form uses
 * because it needs no preflight.
 */
export function isNotJson(headers: Headers): boolean {
  const type = (headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
  return type !== 'application/json';
}

export interface Refusal {
  status: number;
  code: string;
  message: string;
}

/**
 * The refusal a session POST deserves, or null when it may proceed.
 *
 * `requireJson: false` is for a route that ignores its body — sign-out must still work for a
 * request that sends none.
 */
export function refuseSessionPost(
  headers: Headers,
  options: { requireJson?: boolean } = {},
): Refusal | null {
  if (isCrossSite(headers)) {
    return { status: 403, code: 'CrossOrigin', message: 'Cross-origin request refused' };
  }
  if (options.requireJson !== false && isNotJson(headers)) {
    return { status: 415, code: 'UnsupportedMediaType', message: 'Expected application/json' };
  }
  return null;
}
