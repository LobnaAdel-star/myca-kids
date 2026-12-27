import { apiOrigin, DEFAULT_ACCESS_TTL } from './config';

export interface UpstreamResult<T> {
  ok: boolean;
  status: number;
  body: T;
  code?: string;
  message?: string;
  errors?: Record<string, string[]>;
}

function readError(parsed: unknown): Pick<UpstreamResult<unknown>, 'code' | 'message' | 'errors'> {
  if (!parsed || typeof parsed !== 'object') return {};
  const body = parsed as Record<string, unknown>;

  const data = body.data;
  const code =
    data && typeof data === 'object' && typeof (data as Record<string, unknown>).code === 'string'
      ? ((data as Record<string, unknown>).code as string)
      : undefined;

  const rawErrors = body.errors;
  let errors: Record<string, string[]> | undefined;
  if (rawErrors && typeof rawErrors === 'object' && !Array.isArray(rawErrors)) {
    errors = {};
    for (const [field, messages] of Object.entries(rawErrors as Record<string, unknown>)) {
      if (Array.isArray(messages)) errors[field] = messages.map(String);
      else if (typeof messages === 'string') errors[field] = [messages];
    }
  }

  return {
    code,
    message: typeof body.message === 'string' ? body.message : undefined,
    errors,
  };
}

export async function postToApi<T>(
  path: string,
  body: unknown,
  bearer?: string,
  forwardedFor?: string | null,
): Promise<UpstreamResult<T>> {
  let res: Response;
  try {
    res = await fetch(apiOrigin() + path, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        accept: 'application/json',
        'x-client-type': 'web',
        ...(bearer ? { authorization: `Bearer ${bearer}` } : {}),
        ...(forwardedFor ? { 'x-forwarded-for': forwardedFor } : {}),
      },
      body: JSON.stringify(body),
      cache: 'no-store',
    });
  } catch {
    return { ok: false, status: 502, body: {} as T, code: 'app_bad_gateway' };
  }

  let parsed: unknown = null;
  try {
    parsed = (await res.json()) as unknown;
  } catch {
  }

  return { ok: res.ok, status: res.status, body: (parsed ?? {}) as T, ...readError(parsed) };
}

export function envelope<T>(body: unknown): T | undefined {
  if (!body || typeof body !== 'object') return undefined;
  const data = (body as Record<string, unknown>).data;
  return (data ?? undefined) as T | undefined;
}

export interface TokenPairData {
  access_token?: string;
  refresh_token?: string;
  token_type?: string;
  expires_in?: number;
  user?: Record<string, unknown>;
}

export interface RotatedSession {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export type SessionRotation =
  | { outcome: 'rotated'; session: RotatedSession }
  | { outcome: 'rejected' }
  | { outcome: 'unreachable' };

const REFRESH_REJECTED_STATUSES = new Set([401, 403]);

const inFlight = new Map<string, Promise<SessionRotation>>();

const recent = new Map<string, { rotation: SessionRotation; at: number }>();
const REPLAY_WINDOW_MS = 60_000;
const REPLAY_MAX_ENTRIES = 500;

function rememberRotation(oldToken: string, rotation: SessionRotation): void {
  // An unreachable API says nothing about the session, so the next request must be free to try again.
  if (rotation.outcome === 'unreachable') return;

  if (recent.size >= REPLAY_MAX_ENTRIES) {
    const cutoff = Date.now() - REPLAY_WINDOW_MS;
    for (const [key, entry] of recent) if (entry.at < cutoff) recent.delete(key);
    if (recent.size >= REPLAY_MAX_ENTRIES) {
      const oldest = recent.keys().next();
      if (!oldest.done) recent.delete(oldest.value);
    }
  }
  recent.set(oldToken, { rotation, at: Date.now() });
}

function replayRotation(oldToken: string): SessionRotation | undefined {
  const hit = recent.get(oldToken);
  if (!hit) return undefined;
  if (Date.now() - hit.at > REPLAY_WINDOW_MS) {
    recent.delete(oldToken);
    return undefined;
  }
  return hit.rotation;
}

function rotationFrom(res: UpstreamResult<unknown>): SessionRotation {
  if (!res.ok) {
    return REFRESH_REJECTED_STATUSES.has(res.status) ? { outcome: 'rejected' } : { outcome: 'unreachable' };
  }
  const session = tokenPair(res.body);
  // A 200 without a token pair is a broken answer, not a verdict on the session.
  return session ? { outcome: 'rotated', session } : { outcome: 'unreachable' };
}

export function tokenPair(body: unknown): RotatedSession | null {
  const data = envelope<TokenPairData>(body);
  if (!data?.access_token || !data.refresh_token) return null;
  return {
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    expiresIn: typeof data.expires_in === 'number' ? data.expires_in : DEFAULT_ACCESS_TTL,
  };
}

export function rotateSession(
  refreshToken: string,
  forwardedFor?: string | null,
): Promise<SessionRotation> {
  const replayed = replayRotation(refreshToken);
  if (replayed !== undefined) return Promise.resolve(replayed);

  const existing = inFlight.get(refreshToken);
  if (existing) return existing;

  const pending = (async (): Promise<SessionRotation> => {
    const res = await postToApi<unknown>('/auth/refresh', { refresh_token: refreshToken }, undefined, forwardedFor);
    return rotationFrom(res);
  })()
    .then((rotation) => {
      rememberRotation(refreshToken, rotation);
      return rotation;
    })
    .finally(() => {
      inFlight.delete(refreshToken);
    });

  inFlight.set(refreshToken, pending);
  return pending;
}
