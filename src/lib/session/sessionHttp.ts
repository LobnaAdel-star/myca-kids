'use client';

import { apiError, isApiError, type Http, type HttpOptions } from '@/lib/api';
import { clientHttp, isLocalRoute } from '@/lib/api/http';
import { BAD_GATEWAY } from '@/lib/api/problem';
import { LOGIN_NOTICE_PARAM, type LoginNotice } from '@/components/auth/notice';

const SESSION_END_NOTICE: LoginNotice = 'session-expired';

export const SUSPENDED_PATH = '/account-suspended';

const RETRYABLE_METHODS = new Set(['GET', 'HEAD']);

let ending: Promise<void> | null = null;

const AUTH_PATHS = ['/login', '/register', '/forgot-password', '/reset-password', '/verify-email'];

function isAuthPath(path: string): boolean {
  return window.location.pathname === path || window.location.pathname.startsWith(`${path}/`);
}

function loginHref(notice: LoginNotice): string {
  const params = new URLSearchParams({ [LOGIN_NOTICE_PARAM]: notice });
  const here = window.location.pathname + window.location.search;
  if (here.startsWith('/') && !here.startsWith('//') && !AUTH_PATHS.some(isAuthPath)) {
    params.set('returnUrl', here);
  }
  return `/login?${params.toString()}`;
}

export function endSession(notice: LoginNotice = SESSION_END_NOTICE): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  ending ??= (async () => {
    try {
      await clientHttp('POST', '/api/session/logout', { body: {} });
    } catch {
    }
    if (
      isAuthPath('/login') &&
      new URLSearchParams(window.location.search).has(LOGIN_NOTICE_PARAM)
    ) {
      return;
    }
    window.location.replace(loginHref(notice));
  })();
  return ending;
}

let suspending = false;

function goToSuspended(): void {
  if (typeof window === 'undefined' || suspending) return;
  if (window.location.pathname === SUSPENDED_PATH) return;
  suspending = true;
  window.location.replace(SUSPENDED_PATH);
}

/** A blip the caller can survive: the API never gave a verdict on the session. */
function isTransient(error: unknown): boolean {
  if (isApiError(error)) return error.status >= 500;
  return error instanceof TypeError;
}

function canRetry(method: string, error: unknown): boolean {
  return RETRYABLE_METHODS.has(method.toUpperCase()) && isTransient(error);
}

/** The second failure is the one the student sees: name it as the connection problem it is. */
function connectionProblem(error: unknown): unknown {
  return isTransient(error) ? apiError(BAD_GATEWAY, 502) : error;
}

async function attempt<T>(method: string, path: string, options: HttpOptions): Promise<T> {
  try {
    return await clientHttp<T>(method, path, options);
  } catch (error) {
    if (!isApiError(error) || isLocalRoute(path)) throw error;
    if (error.isBlocked) goToSuspended();
    else if (error.isSessionEnded) void endSession();
    throw error;
  }
}

export const sessionHttp: Http = async <T>(
  method: string,
  path: string,
  options: HttpOptions = {},
): Promise<T> => {
  try {
    return await attempt<T>(method, path, options);
  } catch (error) {
    if (!canRetry(method, error)) throw error;
  }

  try {
    return await attempt<T>(method, path, options);
  } catch (error) {
    throw connectionProblem(error);
  }
};
