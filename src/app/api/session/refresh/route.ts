import {
  applyRotation,
  clearSessionCookies,
  currentRefreshToken,
  errorResponse,
  rotateSession,
} from '@/lib/api/session';
import { clientIp } from '@/lib/api/client-ip';
import { SESSION_ABSENT, SESSION_EXPIRED, BAD_GATEWAY } from '@/lib/api/problem';
import { refuseSessionPost } from '@/lib/api/session-origin';

export async function POST(request: Request): Promise<Response> {
  const refusal = refuseSessionPost(request.headers);
  if (refusal) return errorResponse(refusal.status, refusal.code, refusal.message);

  const refreshToken = await currentRefreshToken();
  if (!refreshToken) {
    await clearSessionCookies();
    return errorResponse(401, SESSION_ABSENT, 'No refresh token');
  }

  const rotation = await rotateSession(refreshToken, clientIp(request.headers));

  if (rotation.outcome === 'unreachable') {
    return errorResponse(502, BAD_GATEWAY, 'Could not reach the API to refresh the session');
  }

  if (rotation.outcome === 'rejected') {
    await clearSessionCookies();
    return errorResponse(401, SESSION_EXPIRED, 'Could not refresh the session');
  }

  await applyRotation(rotation.session);
  return Response.json({ ok: true });
}
