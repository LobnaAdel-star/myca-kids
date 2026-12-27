export const DEFAULT_RETURN_URL = '/profile';

export function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export function sanitizeReturnUrl(raw: string | undefined | null): string {
  if (!raw) return DEFAULT_RETURN_URL;
  if (!raw.startsWith('/')) return DEFAULT_RETURN_URL;
  if (raw.startsWith('//') || /[\\\u0000-\u001f\u007f]/.test(raw)) return DEFAULT_RETURN_URL;
  return raw;
}

/**
 * An admin who signed in from the plain /login, with no return URL of their own, belongs on the
 * dashboard. The session user spells the flag `isAdmin`; the form read `is_admin` off it, which is
 * always undefined, so the redirect never fired and every admin landed on their profile instead.
 */
export function landsOnAdmin(
  session: { user?: { isAdmin?: boolean } } | null | undefined,
  returnUrl: string,
): boolean {
  return session?.user?.isAdmin === true && returnUrl === DEFAULT_RETURN_URL;
}

export function withReturnUrl(path: string, returnUrl: string): string {
  if (!returnUrl || returnUrl === DEFAULT_RETURN_URL) return path;
  return `${path}${path.includes('?') ? '&' : '?'}returnUrl=${encodeURIComponent(returnUrl)}`;
}

const PENDING_RETURN_KEY = 'auth:pending-return-url';
const PENDING_RETURN_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export function rememberReturnUrl(email: string, returnUrl: string): void {
  if (returnUrl === DEFAULT_RETURN_URL) return;
  try {
    window.localStorage.setItem(
      PENDING_RETURN_KEY,
      JSON.stringify({ email: email.trim().toLowerCase(), returnUrl, savedAt: Date.now() }),
    );
  } catch {
  }
}

export function recallReturnUrl(email: string): string {
  try {
    const raw = window.localStorage.getItem(PENDING_RETURN_KEY);
    if (!raw) return DEFAULT_RETURN_URL;
    const pending = parsePendingReturn(raw);
    if (pending && pending.email !== email.trim().toLowerCase()) return DEFAULT_RETURN_URL;
    window.localStorage.removeItem(PENDING_RETURN_KEY);
    return pending ? sanitizeReturnUrl(pending.returnUrl) : DEFAULT_RETURN_URL;
  } catch {
    return DEFAULT_RETURN_URL;
  }
}

function parsePendingReturn(raw: string): { email: string; returnUrl: string } | null {
  try {
    const { email, returnUrl, savedAt } = JSON.parse(raw) as Record<string, unknown>;
    const fresh = typeof savedAt === 'number' && Date.now() - savedAt < PENDING_RETURN_TTL_MS;
    return fresh && typeof email === 'string' && typeof returnUrl === 'string' ? { email, returnUrl } : null;
  } catch {
    return null;
  }
}

export const ADMIN_PATH = process.env.NEXT_PUBLIC_ADMIN_PATH ?? '/admin';
