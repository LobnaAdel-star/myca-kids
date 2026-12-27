import { authToken } from '@/lib/api/http.server';
import {
  clearSessionCookies,
  currentRefreshToken,
  errorResponse,
  postToApi,
} from '@/lib/api/session';
import { refuseSessionPost } from '@/lib/api/session-origin';
import { revokeSessionPair } from '@/lib/api/session-revoke';

// postToApi answers ok:false for every non-2xx, so its own status is the API's answer; only a
// transport failure carries app_bad_gateway, and that is the case with no status at all.
const outcome = (result: Awaited<ReturnType<typeof postToApi>>) => ({
  status: result.code === 'app_bad_gateway' ? 0 : result.status,
  body: result.body,
});

export async function POST(request: Request): Promise<Response> {
  const refusal = refuseSessionPost(request.headers, { requireJson: false });
  if (refusal) return errorResponse(refusal.status, refusal.code, refusal.message);

  const refreshToken = await currentRefreshToken();
  const accessToken = await authToken();

  // `/auth/logout` is protected by auth:api: with no bearer it answers 401 and the refresh token
  // stays valid for thirty days. Rotate first when the access cookie has already gone, then revoke
  // the pair rotation returned, and answer with what the API actually did.
  const revoked = await revokeSessionPair(
    { accessToken, refreshToken },
    {
      refresh: async (token) => outcome(await postToApi('/auth/refresh', { refresh_token: token })),
      logout: async (tokens) =>
        outcome(
          await postToApi(
            '/auth/logout',
            { refresh_token: tokens.refreshToken },
            tokens.accessToken ?? undefined,
          ),
        ),
    },
  );

  await clearSessionCookies();

  // A 401 with no bearer means the session was already dead, which is where sign-out wants to end
  // up. The warning is for the case that matters: we held a live session and could not end it.
  const stuck = revoked.reason === 'unreachable' || (revoked.reason === 'refused' && revoked.presentedToken);
  if (stuck) {
    console.warn(`sign-out cleared the cookies but the API did not revoke the session (${revoked.reason})`);
  }

  return Response.json({ success: true, revoked: revoked.revoked, reason: revoked.reason });
}
