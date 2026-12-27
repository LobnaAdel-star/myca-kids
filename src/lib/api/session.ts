import { cookies } from 'next/headers';
import {
  accessMaxAge,
  COOKIE_BASE,
  REFRESH_COOKIE,
  REFRESH_MAX_AGE,
  TOKEN_COOKIE,
} from './config';
import { tokenPair, type RotatedSession } from './rotate';

export { postToApi, rotateSession, envelope, tokenPair } from './rotate';
export type { RotatedSession, UpstreamResult, TokenPairData } from './rotate';
export { REFRESH_COOKIE, TOKEN_COOKIE } from './config';

export interface ApiUser {
  id?: number;
  first_name?: string | null;
  last_name?: string | null;
  full_name?: string;
  email?: string;
  username?: string | null;
  image?: string | null;
  is_admin?: boolean;
  is_instructor?: boolean;
  status?: number;
}

export interface SessionUser {
  id: string;
  email: string;
  username: string | null;
  name: string;
  confirmed: boolean;
  isInstructor: boolean;
  isAdmin: boolean;
}

export async function setAccessCookie(token: string, expiresIn?: number): Promise<void> {
  (await cookies()).set(TOKEN_COOKIE, token, { ...COOKIE_BASE, maxAge: accessMaxAge(expiresIn) });
}

export async function setRefreshCookie(token: string, maxAge: number): Promise<void> {
  (await cookies()).set(REFRESH_COOKIE, token, {
    ...COOKIE_BASE,
    maxAge: Math.min(REFRESH_MAX_AGE, Math.max(0, maxAge)),
  });
}

export async function clearSessionCookies(): Promise<void> {
  const jar = await cookies();
  jar.delete(TOKEN_COOKIE);
  jar.delete(REFRESH_COOKIE);
}

export async function currentRefreshToken(): Promise<string | null> {
  return (await cookies()).get(REFRESH_COOKIE)?.value ?? null;
}

export async function applyRotation(session: RotatedSession): Promise<void> {
  await setAccessCookie(session.accessToken, session.expiresIn);
  await setRefreshCookie(session.refreshToken, REFRESH_MAX_AGE);
}

export function sessionUser(user: ApiUser | undefined): SessionUser {
  const name =
    user?.full_name ||
    [user?.first_name, user?.last_name].filter(Boolean).join(' ').trim() ||
    user?.username ||
    user?.email ||
    '';
  return {
    id: user?.id !== undefined ? String(user.id) : '',
    email: user?.email ?? '',
    username: user?.username || null,
    name,
    confirmed: user?.status !== 0,
    isInstructor: user?.is_instructor === true,
    isAdmin: user?.is_admin === true,
  };
}

export async function establishSession(
  body: unknown,
): Promise<{ ok: true } | { ok: false; status: number; code: string; message?: string }> {
  const pair = tokenPair(body);
  if (!pair) {
    return { ok: false, status: 502, code: 'app_bad_gateway', message: 'No token pair returned' };
  }
  await applyRotation(pair);
  return { ok: true };
}

export function errorResponse(
  status: number,
  code: string,
  message: string,
  init?: ResponseInit,
  data?: Record<string, unknown>,
): Response {
  return Response.json({ success: false, message, data: { ...data, code } }, { ...init, status });
}

export function deviceLabelFrom(userAgent: string | null): string | undefined {
  if (!userAgent) return undefined;
  const browser = /Edg\//.test(userAgent)
    ? 'Edge'
    : /OPR\//.test(userAgent)
      ? 'Opera'
      : /Firefox\//.test(userAgent)
        ? 'Firefox'
        : /Chrome\//.test(userAgent)
          ? 'Chrome'
          : /Safari\//.test(userAgent)
            ? 'Safari'
            : null;
  const os = /Windows/.test(userAgent)
    ? 'Windows'
    : /Android/.test(userAgent)
      ? 'Android'
      : /iPhone|iPad|iOS/.test(userAgent)
        ? 'iOS'
        : /Mac OS X/.test(userAgent)
          ? 'macOS'
          : /Linux/.test(userAgent)
            ? 'Linux'
            : null;
  if (!browser && !os) return undefined;
  return [browser, os].filter(Boolean).join(' on ');
}

