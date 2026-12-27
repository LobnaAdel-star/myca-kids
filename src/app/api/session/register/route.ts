import { errorResponse, establishSession, postToApi, sessionUser, type ApiUser } from '@/lib/api/session';
import { clientIp } from '@/lib/api/client-ip';
import { refuseSessionPost } from '@/lib/api/session-origin';

export async function POST(request: Request): Promise<Response> {
  const refusal = refuseSessionPost(request.headers);
  if (refusal) return errorResponse(refusal.status, refusal.code, refusal.message);

  let payload: {
    username?: string;
    email?: string;
    phone?: string;
    password?: string;
    password_setup?: boolean;
    defer_welcome?: boolean;
    first_name?: string;
    last_name?: string;
    context?: string;
  };
  try {
    payload = (await request.json()) as typeof payload;
  } catch {
    return errorResponse(400, 'ValidationError', 'Invalid request body');
  }

  const { email, password } = payload;
  const passwordSetup = payload.password_setup === true;
  if (!email || (!password && !passwordSetup)) {
    return errorResponse(400, 'ValidationError', 'Missing email or password');
  }

  const created = await postToApi<{
    data?: { user?: ApiUser; verification_required?: boolean };
  }>(
    '/auth/register',
    {
      ...(passwordSetup ? { password_setup: true } : { username: payload.username, password }),
      ...(passwordSetup && payload.defer_welcome === true ? { defer_welcome: true } : {}),
      email,
      phone: payload.phone ?? null,
      ...(payload.first_name ? { first_name: payload.first_name } : {}),
      ...(payload.last_name ? { last_name: payload.last_name } : {}),
      ...(payload.context === 'kids' ? { context: 'kids' } : {}),
    },
    undefined,
    clientIp(request.headers),
  );

  if (!created.ok) {
    return Response.json(
      {
        success: false,
        message: created.message ?? 'Registration failed',
        data: { code: created.code ?? 'ValidationError' },
        ...(created.errors ? { errors: created.errors } : {}),
      },
      { status: created.status >= 400 ? created.status : 422 },
    );
  }

  const registration = created.body?.data;

  if (registration?.verification_required === true) {
    return Response.json({
      user: sessionUser(registration.user),
      signedIn: false,
      verificationRequired: true,
      email,
    });
  }

  const established = await establishSession(created.body);

  return Response.json({
    user: sessionUser(created.body?.data?.user),
    signedIn: established.ok,
    verificationRequired: false,
  });
}
