/**
 * The caller's address, as the edge saw it. Same rule as the dashboard's
 * `lib/client-address.ts` so the two apps agree.
 *
 * `x-forwarded-for` is appended to by each hop, so the leftmost entry is whatever the client chose
 * to claim: take the rightmost hop that is not a private address instead. A request that never
 * went through the edge then yields nothing rather than an address the caller picked.
 */
const EDGE_ADDRESS_HEADER = 'cf-connecting-ip';
const EDGE_SECRET_HEADER = 'x-edge-secret';

const PRIVATE_V4 = [/^10\./, /^127\./, /^192\.168\./, /^172\.(1[6-9]|2\d|3[01])\./, /^169\.254\./];
const PRIVATE_V6 = [/^::1$/, /^f[cd][0-9a-f]{2}:/i, /^fe80:/i];

export function isPrivateAddress(address: string): boolean {
  return [...PRIVATE_V4, ...PRIVATE_V6].some((pattern) => pattern.test(address));
}

export function clientIp(headers: Headers, edgeSecret = process.env.EDGE_SHARED_SECRET): string | null {
  const edge = headers.get(EDGE_ADDRESS_HEADER)?.trim();
  if (edge && isAddress(edge) && cameFromTheEdge(headers, edgeSecret)) return edge;

  const hops = (headers.get('x-forwarded-for') ?? '')
    .split(',')
    .map((hop) => hop.trim())
    .filter(Boolean);
  for (let i = hops.length - 1; i >= 0; i--) {
    if (!isPrivateAddress(hops[i])) return hops[i];
  }
  if (hops.length > 0) return null;

  const real = headers.get('x-real-ip')?.trim();
  if (real && !isPrivateAddress(real)) return real;

  return null;
}

/**
 * The address header is worth nothing unless the edge added it: anyone can send `cf-connecting-ip`.
 * It is believed only when a shared secret is configured and the request carries it, and while the
 * secret is absent the address is worked out the way it was before, so deploying this ahead of the
 * Cloudflare rule changes nothing.
 */
function cameFromTheEdge(headers: Headers, edgeSecret: string | undefined): boolean {
  const configured = edgeSecret?.trim();
  if (!configured) return false;

  const offered = headers.get(EDGE_SECRET_HEADER)?.trim() ?? '';

  // Both sides are hashed to a fixed width before the comparison, so neither the length of the
  // configured secret nor the length of the offered one can be read from how long this takes.
  const offeredDigest = digest(offered);
  const configuredDigest = digest(configured);

  let difference = 0;
  for (let i = 0; i < offeredDigest.length; i++) {
    difference |= offeredDigest.charCodeAt(i) ^ configuredDigest.charCodeAt(i);
  }

  return difference === 0;
}

/** A short fixed-width digest. Not a password hash: it only makes the comparison length-blind. */
function digest(value: string): string {
  let first = 0x811c9dc5;
  let second = 0x01000193;

  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    first = Math.imul(first ^ code, 16777619) >>> 0;
    second = Math.imul(second + code, 2246822519) >>> 0;
  }

  return first.toString(16).padStart(8, '0') + second.toString(16).padStart(8, '0');
}

const IPV4 = /^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/;

/** A dotted quad, or an IPv6 address with real groups and at most one gap. */
function isAddress(value: string): boolean {
  if (IPV4.test(value)) return true;

  if (!/^[0-9a-f:.]+$/i.test(value) || value.includes(':::')) return false;

  const gaps = value.split('::').length - 1;
  if (gaps > 1) return false;

  const groups = value.split(':').filter((group) => group !== '');
  if (!groups.every((group) => /^[0-9a-f]{1,4}$/i.test(group))) return false;

  return gaps === 1 ? groups.length <= 7 : groups.length === 8;
}
