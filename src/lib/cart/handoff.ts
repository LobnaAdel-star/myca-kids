export const HANDOFF_COURSES_PARAM = 'courses';
export const HANDOFF_BUNDLES_PARAM = 'bundles';
export const HANDOFF_COUPON_PARAM = 'coupon';
export const APP_HANDOFF_COOKIE = 'lms_app_handoff';
export const HANDOFF_FAILURE_PARAM = 'handoff';
export const HANDOFF_FAILURE_VALUE = 'expired';
export const HANDOFF_DEVICE_LIMIT_VALUE = 'device_limit';
export const HANDOFF_DEVICE_LIMIT_CODE = 'DEVICE_LIMIT_REACHED';

const TOKEN_PATTERN = /^[A-Za-z0-9._-]{16,8192}$/;
const COURSE_ID_PATTERN = /^[1-9]\d{0,9}$/;
const COUPON_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

export interface HandoffRequest {
  token: string | null;
  courseIds: string[];
  couponCode: string | null;
}

export function readCourseIds(raw: string | null | undefined, limit: number): string[] {
  if (!raw) return [];
  const ids = raw
    .split(',')
    .map((part) => part.trim())
    .filter((part) => COURSE_ID_PATTERN.test(part));
  return [...new Set(ids)].slice(0, limit);
}

export const readBundleIds = readCourseIds;

export function readCouponCode(raw: string | null | undefined): string | null {
  const code = raw?.trim() ?? '';
  return COUPON_PATTERN.test(code) ? code : null;
}

export function readHandoff(params: URLSearchParams, limit: number): HandoffRequest {
  const token = params.get('token')?.trim() ?? '';
  return {
    token: TOKEN_PATTERN.test(token) ? token : null,
    courseIds: readCourseIds(params.get('course_ids'), limit),
    couponCode: readCouponCode(params.get('coupon_code')),
  };
}

export function cartPrefillPath(courseIds: string[], bundleIds: string[], couponCode: string | null): string {
  const query = new URLSearchParams();
  if (courseIds.length > 0) query.set(HANDOFF_COURSES_PARAM, courseIds.join(','));
  if (bundleIds.length > 0) query.set(HANDOFF_BUNDLES_PARAM, bundleIds.join(','));
  if (couponCode) query.set(HANDOFF_COUPON_PARAM, couponCode);
  const search = query.toString();
  return search ? `/cart?${search}` : '/cart';
}

export function tokenLifetime(token: string, now = Date.now()): number | undefined {
  const payload = token.split('.')[1];
  if (!payload) return undefined;
  try {
    const json = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/'))) as { exp?: unknown };
    if (typeof json.exp !== 'number') return undefined;
    return Math.floor(json.exp - now / 1000);
  } catch {
    return undefined;
  }
}
