import { errorResponse, establishSession, postToApi, sessionUser, type ApiUser } from '@/lib/api/session';
import { clientIp } from '@/lib/api/client-ip';
import { ACCOUNT_BLOCKED, INVALID_CREDENTIALS } from '@/lib/api/problem';
import { refuseSessionPost } from '@/lib/api/session-origin';

const CODE_PATTERN = /^\d{6}$/;

export async function POST(request: Request): Promise<Response> {
  const refusal = refuseSessionPost(request.headers);
  if (refusal) return errorResponse(refusal.status, refusal.code, refusal.message);

  let payload: { email?: unknown; code?: unknown };
  try {
    payload = (await request.json()) as typeof payload;
  } catch {
    return errorResponse(400, 'ValidationError', 'Invalid request body');
  }

  const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
  const code = typeof payload.code === 'string' ? payload.code.trim() : '';

  if (!email || !CODE_PATTERN.test(code)) {
    return errorResponse(400, 'ValidationError', 'Missing email or 6-digit code');
  }

  const verified = await postToApi<{ data?: { user?: ApiUser } }>(
    '/auth/login/code/verify',
    { email, code },
    undefined,
    clientIp(request.headers),
  );

  if (!verified.ok) {
    const status = verified.status >= 400 ? verified.status : 401;
    const fallbackCode =
      status === 401 ? INVALID_CREDENTIALS : status === 403 ? ACCOUNT_BLOCKED : 'ValidationError';
    return errorResponse(status, verified.code ?? fallbackCode, verified.message ?? 'Invalid code');
  }

  const established = await establishSession(verified.body);
  if (!established.ok) {
    return errorResponse(
      established.status,
      established.code,
      established.message ?? 'Could not start the session',
    );
  }

  return Response.json({ user: sessionUser(verified.body?.data?.user) });
}
