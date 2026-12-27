import { apiOrigin, authToken } from '@/lib/api/http.server';
import { SESSION_ABSENT, SESSION_EXPIRED, BAD_GATEWAY } from '@/lib/api/problem';
import {
  applyRotation,
  clearSessionCookies,
  currentRefreshToken,
  rotateSession,
} from '@/lib/api/session';
import {
  blockedRoot,
  carriesUpload,
  forwardRequestHeaders,
  maxRelayBodyBytes,
  readBodyWithinLimit,
  relayResponseHeaders,
  sanitiseSegments,
  SMALL_RELAY_BODY_BYTES,
  upstreamPath,
} from '@/lib/api/bff-relay';
import { clientIp } from '@/lib/api/client-ip';
import { isCrossSite } from '@/lib/api/session-origin';

function isCurrentUserPath(segments: string[]): boolean {
  return segments.length === 2 && segments[0] === 'auth' && segments[1] === 'me';
}

function errorBody(status: number, code: string, message: string): Response {
  return Response.json({ success: false, message, data: { code } }, { status });
}

interface Attempt {
  url: string;
  method: string;
  headers: Headers;
  body: Blob | undefined;
  signal: AbortSignal;
  forwardedFor: string | null;
}

async function send(attempt: Attempt, token: string | null): Promise<Response | null> {
  const headers = new Headers(attempt.headers);
  if (token) headers.set('authorization', `Bearer ${token}`);
  else headers.delete('authorization');
  headers.set('x-client-type', 'web');
  if (attempt.forwardedFor) headers.set('x-forwarded-for', attempt.forwardedFor);

  try {
    return await fetch(attempt.url, {
      method: attempt.method,
      headers,
      body: attempt.body,
      signal: attempt.signal,
      redirect: 'manual',
      cache: 'no-store',
    });
  } catch {
    return null;
  }
}

async function forward(request: Request, path: string[]): Promise<Response> {
  // One sanitised array for the check, the upstream path and the current-user test, so the
  // segments that are checked and the segments that are sent are the same by construction. A path
  // whose empty or dot segments would be dropped on the way is refused outright.
  const segments = sanitiseSegments(path);
  if (segments.length !== path.length || blockedRoot(segments)) {
    return errorBody(404, 'app_not_found', 'Not found');
  }

  // One check for both apps: the relay refuses a cross-site request exactly where the session
  // routes do. It does not take the JSON rule — a relay carries multipart uploads.
  if (isCrossSite(request.headers)) {
    return errorBody(403, 'app_cross_origin', 'Cross-origin request refused');
  }

  const search = new URL(request.url).search;
  const url = apiOrigin() + upstreamPath(segments) + search;

  const headers = forwardRequestHeaders(request.headers);

  const method = request.method;
  const hasBody = method !== 'GET' && method !== 'HEAD';

  let token = await authToken();

  // An upload is buffered only for a caller that has a session; anyone else is refused here,
  // before the body is read, so an anonymous POST cannot cost the process its memory.
  if (hasBody && carriesUpload(segments) && token === null) {
    return errorBody(401, SESSION_ABSENT, 'Not signed in');
  }

  // Every route gets a ceiling; the upload paths get the one that fits a real upload, the rest get
  // a small one, so an anonymous POST of any size is refused before it is held.
  const limit = carriesUpload(segments) ? maxRelayBodyBytes() : SMALL_RELAY_BODY_BYTES;
  const body = hasBody ? await readBodyWithinLimit(request, limit) : undefined;

  if (body === null) {
    return errorBody(413, 'app_body_too_large', 'Request body too large');
  }

  const attempt: Attempt = {
    url,
    method,
    headers,
    body,
    signal: request.signal,
    forwardedFor: clientIp(request.headers),
  };

  let refreshToken: string | null = null;

  if (isCurrentUserPath(segments)) {
    refreshToken = await currentRefreshToken();
    if (!token && !refreshToken) {
      return Response.json(
        { success: false, message: 'Not signed in', data: null },
        { status: 200, headers: { 'cache-control': 'private, no-store' } },
      );
    }
  }

  let upstream = await send(attempt, token);
  if (!upstream) {
    return errorBody(502, BAD_GATEWAY, 'تعذّر الوصول إلى الخادم');
  }

  if (upstream.status === 401) {
    await upstream.body?.cancel();
    refreshToken ??= await currentRefreshToken();

    if (!refreshToken) {
      await clearSessionCookies();
      return errorBody(401, SESSION_ABSENT, 'Not signed in');
    }

    const rotation = await rotateSession(refreshToken, attempt.forwardedFor);

    if (rotation.outcome === 'rejected') {
      await clearSessionCookies();
      return errorBody(401, SESSION_EXPIRED, 'Session ended');
    }

    if (rotation.outcome === 'unreachable') {
      return errorBody(502, BAD_GATEWAY, 'تعذّر الوصول إلى الخادم');
    }

    await applyRotation(rotation.session);
    token = rotation.session.accessToken;

    const retried = await send(attempt, token);
    if (!retried) return errorBody(502, BAD_GATEWAY, 'تعذّر الوصول إلى الخادم');
    upstream = retried;

    if (upstream.status === 401) {
      await upstream.body?.cancel();
      await clearSessionCookies();
      return errorBody(401, SESSION_EXPIRED, 'Session ended');
    }
  }

  return new Response(upstream.body, {
    status: upstream.status,
    headers: relayResponseHeaders(upstream.headers),
  });
}

export async function GET(request: Request, ctx: { params: Promise<{ path: string[] }> }) {
  return forward(request, (await ctx.params).path);
}
export async function POST(request: Request, ctx: { params: Promise<{ path: string[] }> }) {
  return forward(request, (await ctx.params).path);
}
export async function PATCH(request: Request, ctx: { params: Promise<{ path: string[] }> }) {
  return forward(request, (await ctx.params).path);
}
export async function PUT(request: Request, ctx: { params: Promise<{ path: string[] }> }) {
  return forward(request, (await ctx.params).path);
}
export async function DELETE(request: Request, ctx: { params: Promise<{ path: string[] }> }) {
  return forward(request, (await ctx.params).path);
}
