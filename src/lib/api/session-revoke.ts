// The dashboard keeps its own copy of this module (separate Docker build contexts, no shared
// package) — `dashboard/src/lib/session-revoke.ts` is the canonical one and this file must match it
// from the first export down. `session-revoke-parity.test.ts` fails on any drift.

export type RevokeReason = 'no-session' | 'revoked' | 'refused' | 'unreachable';

export interface RevokeOutcome {
  revoked: boolean;
  reason: RevokeReason;
  /** The refresh token that was revoked, or the one rotation left live when revoking failed. */
  refreshToken: string | null;
  /**
   * Whether the revoke carried an access token. Without one a 401 means the session was already
   * dead, which is the state sign-out wants; with one it means we held a live session and the API
   * refused to end it.
   */
  presentedToken: boolean;
}

export interface RevokeDeps {
  refresh: (refreshToken: string) => Promise<{ status: number; body: unknown }>;
  logout: (tokens: { accessToken: string | null; refreshToken: string }) => Promise<{
    status: number;
    body: unknown;
  }>;
}

const rotatedPair = (body: unknown): { accessToken: string; refreshToken: string } | null => {
  const data = (body as { data?: { access_token?: string; refresh_token?: string } } | null)?.data;
  if (!data?.access_token) return null;
  return { accessToken: data.access_token, refreshToken: data.refresh_token ?? '' };
};

export async function revokeSessionPair(
  tokens: { accessToken: string | null; refreshToken: string | null },
  deps: RevokeDeps,
): Promise<RevokeOutcome> {
  if (!tokens.refreshToken) {
    return { revoked: false, reason: 'no-session', refreshToken: null, presentedToken: false };
  }

  let refreshToken = tokens.refreshToken;
  let accessToken = tokens.accessToken;

  if (!accessToken) {
    const rotated = await deps.refresh(refreshToken);
    const pair = rotated.status === 200 ? rotatedPair(rotated.body) : null;
    if (pair) {
      accessToken = pair.accessToken;
      refreshToken = pair.refreshToken || refreshToken;
    }
  }

  const result = await deps.logout({ accessToken, refreshToken });
  const revoked = result.status >= 200 && result.status < 300;
  const reason: RevokeReason = revoked ? 'revoked' : result.status === 0 ? 'unreachable' : 'refused';

  return { revoked, reason, refreshToken, presentedToken: Boolean(accessToken) };
}
