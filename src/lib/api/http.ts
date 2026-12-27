import { ApiError, apiError, BAD_GATEWAY, problemFromApiError } from './problem';

export interface HttpOptions {
  query?: Record<string, string | number | boolean | readonly (string | number | boolean)[] | null | undefined>;
  body?: unknown;
  rawBody?: BodyInit;
  contentType?: string;
  headers?: Record<string, string>;
  responseType?: 'json' | 'blob';
  cache?: RequestCache;
  next?: { revalidate?: number | false; tags?: string[] };
  onHeaders?: (headers: Headers) => void;
}

export interface Http {
  <T>(method: string, path: string, options?: HttpOptions): Promise<T>;
}

export function withQuery(path: string, query?: HttpOptions['query']): string {
  if (!query) return path;
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) {
    if (Array.isArray(v)) {
      for (const item of v) sp.append(k, String(item));
    } else if (v !== undefined && v !== null && v !== '') sp.set(k, String(v));
  }
  const qs = sp.toString();
  if (!qs) return path;
  return path.includes('?') ? `${path}&${qs}` : `${path}?${qs}`;
}

export function isLocalRoute(path: string): boolean {
  return path.startsWith('/api/session/') || path.startsWith('/api/bff/');
}

export async function handle<T>(
  res: Response,
  onHeaders?: (h: Headers) => void,
  responseType: 'json' | 'blob' = 'json',
): Promise<T> {
  onHeaders?.(res.headers);

  if (responseType === 'blob' && res.ok) {
    return (await res.blob()) as T;
  }

  const text = res.status === 204 || res.status === 304 ? '' : await res.text();

  let body: unknown = undefined;
  let parsed = false;
  if (text) {
    try {
      body = JSON.parse(text) as unknown;
      parsed = true;
    } catch {
    }
  }

  if (!res.ok) {
    throw new ApiError(problemFromApiError(parsed ? body : null, res.status, res.headers));
  }

  if (!parsed) {
    if (!text) return undefined as T;
    throw apiError(BAD_GATEWAY, 502, 'Upstream returned a non-JSON body');
  }

  return body as T;
}

const BFF_BASE = '/api/bff';

export const clientHttp: Http = async <T>(
  method: string,
  path: string,
  options: HttpOptions = {},
): Promise<T> => {
  const rel = withQuery(path, options.query);
  const url = isLocalRoute(path) ? rel : BFF_BASE + rel;

  const hasRaw = options.rawBody !== undefined;
  const hasJson = !hasRaw && options.body !== undefined;
  const isForm = hasRaw && typeof FormData !== 'undefined' && options.rawBody instanceof FormData;

  const res = await fetch(url, {
    method,
    credentials: 'same-origin',
    headers: {
      accept: options.responseType === 'blob' ? '*/*' : 'application/json',
      ...(hasRaw && options.contentType && !isForm ? { 'content-type': options.contentType } : {}),
      ...(hasJson ? { 'content-type': 'application/json' } : {}),
      ...options.headers,
    },
    body: hasRaw ? options.rawBody : hasJson ? JSON.stringify(options.body) : undefined,
    cache: 'no-store',
  });
  return handle<T>(res, options.onHeaders, options.responseType);
};
