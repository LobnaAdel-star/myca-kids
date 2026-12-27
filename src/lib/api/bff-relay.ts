const STRIP_REQUEST_HEADERS = new Set([
  'host',
  'connection',
  'keep-alive',
  'transfer-encoding',
  'upgrade',
  'proxy-authorization',
  'proxy-authenticate',
  'te',
  'trailer',
  'content-length',
  'origin',
  'referer',
  'cookie',
  'authorization',
  'accept-encoding',
  'x-forwarded-for',
  'x-forwarded-host',
  'x-forwarded-proto',
  'x-real-ip',
  'cf-connecting-ip',
]);

const STRIP_RESPONSE_HEADERS = new Set([
  'content-encoding',
  'content-length',
  'transfer-encoding',
  'connection',
  'keep-alive',
  'set-cookie',
]);

export function sanitiseSegments(segments: string[]): string[] {
  return segments.filter((s) => s.length > 0 && s !== '.' && s !== '..');
}

const FORBIDDEN_ROOTS = new Set(['admin', 'mcp']);

/**
 * The roots the BFF refuses to relay, read from the segments that will actually be sent upstream.
 *
 * The check has to run on the sanitised segments, not the raw ones: `/api/bff//admin/users` and
 * `/api/bff/./admin/users` arrive as `['', 'admin', 'users']` and `['.', 'admin', 'users']`, whose
 * first segment is not "admin", while the upstream path drops the empty and dot segments and ends
 * up at `/admin/users`. Percent-encoded forms are decoded here for the same reason.
 */
export function blockedRoot(segments: string[]): boolean {
  const clean = sanitiseSegments(segments);
  if (clean.length === 0) return false;
  const first = decodeSegment(clean[0]).trim().toLowerCase();
  // A segment that decodes to a slash is a path in disguise, and goes upstream as one segment.
  if (first.includes('/') || first.includes('\\')) return true;
  return FORBIDDEN_ROOTS.has(first);
}

function decodeSegment(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

export function upstreamPath(segments: string[]): string {
  return '/' + sanitiseSegments(segments).map(encodeURIComponent).join('/');
}

export function forwardRequestHeaders(requestHeaders: Headers): Headers {
  const headers = new Headers();
  requestHeaders.forEach((value, key) => {
    if (!STRIP_REQUEST_HEADERS.has(key.toLowerCase())) headers.set(key, value);
  });
  return headers;
}

/**
 * Content types a browser will run script from. A relayed body of one of these comes back from the
 * API with no policy of its own, and the BFF is same-origin with the app, so it would run with the
 * app's origin: it gets the strictest policy there is instead.
 */
const EXECUTABLE_CONTENT_TYPES = new Set(['image/svg+xml', 'text/html', 'application/xhtml+xml']);

function isExecutableContentType(value: string | null): boolean {
  if (!value) return false;
  const bare = value.split(';')[0].trim().toLowerCase();
  return EXECUTABLE_CONTENT_TYPES.has(bare);
}

export function relayResponseHeaders(upstreamHeaders: Headers): Headers {
  const encoding = upstreamHeaders.get('content-encoding')?.trim().toLowerCase();
  const encoded = !!encoding && encoding !== 'identity';
  const headers = new Headers();
  upstreamHeaders.forEach((value, key) => {
    const name = key.toLowerCase();
    if (name === 'content-length' && !encoded) headers.set(key, value);
    else if (!STRIP_RESPONSE_HEADERS.has(name)) headers.set(key, value);
  });

  if (isExecutableContentType(headers.get('content-type'))) {
    headers.set('content-security-policy', "sandbox; default-src 'none'");
    headers.set('x-content-type-options', 'nosniff');
  }

  return headers;
}

/**
 * The largest body the relay will hold. The source is `api/config/api.php`, `uploads.types.video.max_kb`
 * (default 500 MB, `UPLOAD_MAX_VIDEO_KB`): the relay has to carry the largest upload the API accepts,
 * so that value and `BFF_MAX_BODY_BYTES` move together. A megabyte of headroom covers multipart
 * framing and the fields around the file. `bff-relay.test.ts` reads the PHP default and fails when the
 * two drift apart.
 */
export function maxRelayBodyBytes(): number {
  const configured = Number(process.env.BFF_MAX_BODY_BYTES ?? '');
  if (Number.isFinite(configured) && configured > 0) return configured;

  return 512_000 * 1024 + 1024 * 1024;
}

/**
 * Reads the request body, stopping the moment it passes the cap. A declared length over the cap
 * is refused without reading at all; a chunked body is counted as it arrives, so a client that
 * lies about its size is cut off at the same limit. The body is handed on as a Blob because fetch
 * streams it and the retry after a 401 refresh can send the same body again, which a consumed
 * stream could not; it is not a memory saving, since building the Blob copies the chunks once.
 */
export async function readBodyWithinLimit(request: Request, limit = maxRelayBodyBytes()): Promise<Blob | null> {
  const declared = Number(request.headers.get('content-length') ?? '');
  if (Number.isFinite(declared) && declared > limit) return null;

  if (!request.body) return new Blob([]);

  const reader = request.body.getReader();
  const chunks: BlobPart[] = [];
  let total = 0;

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > limit) {
      await reader.cancel().catch(() => {});
      return null;
    }
    chunks.push(value);
  }

  return new Blob(chunks);
}

/**
 * The ceiling for a route that does not carry a file. Our own number, not a copy of a setting: the
 * JSON bodies this app posts are quiz answers, form fields and course payloads, all far below it,
 * while a body over it on a route that has no file to receive is a mistake or an attack.
 */
export const SMALL_RELAY_BODY_BYTES = 1024 * 1024;

/**
 * The routes that carry a file. They are read only for a caller that has a session: an anonymous
 * request to one of them is refused before a byte of its body is buffered, which is the whole
 * point of the cap.
 */
export function carriesUpload(segments: string[]): boolean {
  const first = segments[0] ?? '';
  const last = segments[segments.length - 1] ?? '';

  return first === 'uploads' || first === 'media' || last === 'submissions';
}
