import { cookies } from 'next/headers';
import { apiOrigin, TOKEN_COOKIE } from './config';
import { type Http, type HttpOptions, handle, isLocalRoute, withQuery } from './http';
import { apiError } from './problem';

export { clientHttp } from './http';
export type { Http, HttpOptions } from './http';

export { REFRESH_COOKIE, apiOrigin, TOKEN_COOKIE } from './config';

function isAnonymousCacheablePath(method: string, path: string): boolean {
  if (method.toUpperCase() !== 'GET') return false;

  return (
    /^\/(?:categories|courses)(?:\/|$)/.test(path) ||
    /^\/booklets(?:\/[^/]+)?\/?$/.test(path) ||
    /^\/bundles(?:\/[^/]+)?\/?$/.test(path) ||
    /^\/bootcamps(?:\/[^/]+)?\/?$/.test(path) ||
    /^\/bootcamp-fields(?:\/[^/]+)?\/?$/.test(path) ||
    /^\/bootcamp-locations(?:\/[^/]+)?\/?$/.test(path) ||
    /^\/blog(?:\/|$)/.test(path) ||
    /^\/currencies$/.test(path) ||
    /^\/payments\/gateways$/.test(path) ||
    /^\/openapi\.json$/.test(path) ||
    /^\/instructors\/[^/]+$/.test(path) ||
    /^\/certificates\/verify\/[^/]+$/.test(path) ||
    /^\/certificates\/[^/]+(?:\/image)?$/.test(path)
  );
}

export async function authToken(): Promise<string | null> {
  return (await cookies()).get(TOKEN_COOKIE)?.value ?? null;
}

function transport(resolveToken: () => Promise<string | null>): Http {
  return async <T>(method: string, path: string, options: HttpOptions = {}): Promise<T> => {
    if (isLocalRoute(path)) {
      throw apiError(
        'app_local_route_on_server',
        500,
        `serverHttp cannot call the local route "${path}" — use the cookie directly.`,
      );
    }

    const token = await resolveToken();
    const url = apiOrigin() + withQuery(path, options.query);

    const hasRaw = options.rawBody !== undefined;
    const hasJson = !hasRaw && options.body !== undefined;
    const isForm = hasRaw && options.rawBody instanceof FormData;

    const res = await fetch(url, {
      method,
      headers: {
        accept: options.responseType === 'blob' ? '*/*' : 'application/json',
        'x-client-type': 'web',
        ...(token ? { authorization: `Bearer ${token}` } : {}),
        ...(hasRaw && options.contentType && !isForm ? { 'content-type': options.contentType } : {}),
        ...(hasJson ? { 'content-type': 'application/json' } : {}),
        ...options.headers,
      },
      body: hasRaw ? options.rawBody : hasJson ? JSON.stringify(options.body) : undefined,
      ...(token
        ? { cache: 'no-store' as const }
        : options.next
          ? { next: options.next }
          : options.cache
            ? { cache: options.cache }
            : isAnonymousCacheablePath(method, path)
              ? { next: { revalidate: 300 } }
              : { cache: 'no-store' }),
    });

    return handle<T>(res, options.onHeaders, options.responseType);
  };
}

export const serverHttp: Http = transport(authToken);

export const publicServerHttp: Http = transport(async () => null);
