export type Viewer = 'checking' | 'guest' | 'member' | 'unknown';

export type EnrollControl = 'checking' | 'sign_in' | 'enroll_free' | 'add_to_cart';

export interface ViewerQuery {
  data: object | null | undefined;
  isPending: boolean;
}

const MAX_ME_RETRIES = 2;
const ME_RETRY_BASE_MS = 400;

export function viewerOf({ data, isPending }: ViewerQuery): Viewer {
  if (data) return 'member';
  if (data === null) return 'guest';
  return isPending ? 'checking' : 'unknown';
}

export function enrollControl(viewer: Viewer, free: boolean): EnrollControl {
  // A paid course shows its buy control to a visitor: the control fills the cart and sends them
  // to checkout, which asks them to sign in or create the account and brings them back. The old
  // rule put a sign-in wall where the price and the button belong. Free enrolment still needs an
  // account, so a visitor there is sent to sign in.
  if (viewer === 'checking') return 'checking';
  if (free) return viewer === 'guest' ? 'sign_in' : 'enroll_free';
  return 'add_to_cart';
}

export function shouldRetryMe(failureCount: number, status: number | null): boolean {
  if (failureCount >= MAX_ME_RETRIES) return false;
  return status === null || status >= 500;
}

export function meRetryDelay(failureCount: number): number {
  return ME_RETRY_BASE_MS * 2 ** failureCount;
}

export const meQueryPolicy = {
  staleTime: 60_000,
  retryOnMount: false,
  retryDelay: meRetryDelay,
} as const;
