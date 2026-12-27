import { errorResponse, establishSession, postToApi, sessionUser, type ApiUser } from '@/lib/api/session';
import { clientIp } from '@/lib/api/client-ip';
import { ACCOUNT_BLOCKED, INVALID_CREDENTIALS } from '@/lib/api/problem';
import { refuseSessionPost } from '@/lib/api/session-origin';

export async function POST(request: Request): Promise<Response> {
  const refusal = refuseSessionPost(request.headers);
  if (refusal) return errorResponse(refusal.status, refusal.code, refusal.message);

  let payload: { login?: unknown; identifier?: unknown; email?: unknown; password?: unknown };
  try {
    payload = (await request.json()) as typeof payload;
  } catch {
    return errorResponse(400, 'ValidationError', 'Invalid request body');
  }

  const identifier = payload.login ?? payload.identifier ?? payload.email;
  const { password } = payload;
  if (typeof identifier !== 'string' || !identifier || typeof password !== 'string' || !password) {
    return errorResponse(400, 'ValidationError', 'Missing credentials');
  }

  const login = await postToApi<{ data?: { user?: ApiUser; email?: unknown } }>(
    '/auth/login',
    { login: identifier, email: identifier, password },
    undefined,
    clientIp(request.headers),
  );

  if (!login.ok) {
    const status = login.status >= 400 ? login.status : 401;
    const fallbackCode =
      status === 401 ? INVALID_CREDENTIALS : status === 403 ? ACCOUNT_BLOCKED : 'ValidationError';

    const email = login.body?.data?.email;

    return errorResponse(
      status,
      login.code ?? fallbackCode,
      login.message ?? 'Login failed',
      undefined,
      typeof email === 'string' ? { email } : undefined,
    );
  }

  const established = await establishSession(login.body);
  if (!established.ok) {
    return errorResponse(
      established.status,
      established.code,
      established.message ?? 'Could not start the session',
    );
  }

  return Response.json({ user: sessionUser(login.body?.data?.user) });
}
