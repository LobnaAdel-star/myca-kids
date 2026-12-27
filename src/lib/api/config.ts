export function apiOrigin(): string {
  const raw =
    process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? 'http://127.0.0.1:8011/api/v1';
  return raw.replace(/\/+$/, '');
}

export const TOKEN_COOKIE = 'lms_at';
export const REFRESH_COOKIE = 'lms_rt';

export const DEFAULT_ACCESS_TTL = 86_400;

export const ACCESS_TTL_SKEW = 60;

export const REFRESH_MAX_AGE = 60 * 60 * 24 * 30;

export const COOKIE_BASE = {
  httpOnly: true,
  secure: true,
  sameSite: 'lax',
  path: '/',
} as const;

export function accessMaxAge(expiresIn?: number): number {
  const ttl = typeof expiresIn === 'number' && expiresIn > 0 ? expiresIn : DEFAULT_ACCESS_TTL;
  return Math.max(30, ttl - ACCESS_TTL_SKEW);
}

export function secondsUntil(iso: string | undefined): number {
  if (!iso) return REFRESH_MAX_AGE;
  const at = Date.parse(iso);
  if (Number.isNaN(at)) return REFRESH_MAX_AGE;
  return Math.min(REFRESH_MAX_AGE, Math.max(0, Math.floor((at - Date.now()) / 1000)));
}
