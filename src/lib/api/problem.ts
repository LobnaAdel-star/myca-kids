export type ApiErrorKind =
  | 'expired'
  | 'revoked'
  | 'blocked'
  | 'forbidden'
  | 'rate_limited'
  | 'validation'
  | 'conflict'
  | 'not_found'
  | 'unsupported'
  | 'unavailable'
  | 'other';

export interface BlockedDetails {
  blockedAt: string | null;
  reason: string | null;
}

export interface Problem {
  type: string;
  title: string;
  status: number;
  detail?: string;
  instance?: string;
  requestId?: string;
  code?: string;
  kind?: ApiErrorKind;
  retryAfter?: number;
  fieldErrors?: Record<string, string[]>;
  blocked?: BlockedDetails;
  data?: Record<string, unknown>;
}

export class ApiError extends Error {
  readonly status: number;
  readonly problem: Problem;
  readonly code: string;
  readonly kind: ApiErrorKind;
  readonly retryAfter: number | null;
  readonly fieldErrors: Record<string, string[]> | null;
  readonly data?: Record<string, unknown>;

  constructor(problem: Problem) {
    super(problem.detail ?? problem.title);
    this.name = 'ApiError';
    this.status = problem.status;
    this.problem = problem;
    this.code = problem.code ?? '';
    this.kind = problem.kind ?? kindFor(problem.code, problem.status);
    this.retryAfter = typeof problem.retryAfter === 'number' ? problem.retryAfter : null;
    this.fieldErrors = problem.fieldErrors ?? null;
    this.data = problem.data;
  }

  get userMessage(): string {
    return messageForProblem(this.problem);
  }

  get isRefreshable(): boolean {
    return this.kind === 'expired';
  }

  get isSessionEnded(): boolean {
    return this.kind === 'revoked';
  }

  get isBlocked(): boolean {
    return this.kind === 'blocked';
  }

  get blocked(): BlockedDetails | null {
    return this.problem.blocked ?? null;
  }

  fieldError(field: string): string | null {
    return this.fieldErrors?.[field]?.[0] ?? null;
  }
}

const GENERIC = 'حدث خطأ ما. يرجى المحاولة مرة أخرى.';

export const SESSION_ABSENT = 'app_session_absent';
export const SESSION_EXPIRED = 'app_session_expired';
export const UNSUPPORTED = 'app_unsupported';
export const BAD_GATEWAY = 'app_bad_gateway';

export const ACCOUNT_BLOCKED = 'ACCOUNT_BLOCKED';

export const INVALID_CREDENTIALS = 'app_invalid_credentials';

export const ACCOUNT_INACTIVE = 'ACCOUNT_UNVERIFIED';

export const DEVICE_LIMIT_REACHED = 'DEVICE_LIMIT_REACHED';

const CODE_MESSAGES: Record<string, string> = {
  [SESSION_ABSENT]: 'يجب تسجيل الدخول أولاً.',
  [SESSION_EXPIRED]: 'انتهت صلاحية الجلسة. يرجى تسجيل الدخول مرة أخرى.',
  [UNSUPPORTED]: 'هذه الخاصية غير متاحة حالياً.',
  [BAD_GATEWAY]: 'تعذّر الوصول إلى الخادم. يرجى المحاولة لاحقاً.',
  [ACCOUNT_BLOCKED]: 'تم إيقاف حسابك. يرجى التواصل مع الدعم.',
  [INVALID_CREDENTIALS]: 'بيانات الدخول غير صحيحة. تأكّد من البريد الإلكتروني أو اسم المستخدم وكلمة المرور.',
  [ACCOUNT_INACTIVE]: 'حسابك لم يُفعّل بعد. تحقّق من بريدك الإلكتروني لإكمال التفعيل.',
  [DEVICE_LIMIT_REACHED]:
    'حسابك مسجّل الدخول على الحد الأقصى من الأجهزة. سجّل الخروج من جهاز آخر، أو أعد تعيين كلمة المرور، أو تواصل مع الدعم.',
};

const KIND_MESSAGES: Record<ApiErrorKind, string> = {
  expired: 'انتهت صلاحية الجلسة. يرجى المحاولة مرة أخرى.',
  revoked: 'انتهت صلاحية الجلسة. يرجى تسجيل الدخول مرة أخرى.',
  blocked: 'تم إيقاف حسابك. يرجى التواصل مع الدعم.',
  forbidden: 'ليس لديك صلاحية لهذا الإجراء.',
  rate_limited: 'عدد كبير من المحاولات. يرجى الانتظار قليلاً ثم إعادة المحاولة.',
  validation: 'البيانات المُدخلة غير صالحة.',
  conflict: 'تعذّر إتمام العملية بسبب تعارض في الحالة.',
  not_found: 'العنصر المطلوب غير موجود.',
  unsupported: 'هذه الخاصية غير متاحة حالياً.',
  unavailable: 'الخدمة غير متاحة حالياً. يرجى المحاولة لاحقاً.',
  other: GENERIC,
};

const STATUS_MESSAGES: Record<number, string> = {
  400: 'البيانات المُدخلة غير صالحة.',
  401: 'يجب تسجيل الدخول أولاً.',
  403: 'ليس لديك صلاحية لهذا الإجراء.',
  404: 'العنصر المطلوب غير موجود.',
  409: 'تعذّر إتمام العملية بسبب تعارض في الحالة.',
  413: 'حجم الملف كبير جداً.',
  422: 'البيانات المُدخلة غير صالحة.',
  429: 'عدد كبير من المحاولات. يرجى الانتظار قليلاً ثم إعادة المحاولة.',
  500: GENERIC,
  502: 'تعذّر الوصول إلى الخادم. يرجى المحاولة لاحقاً.',
  503: 'الخدمة غير متاحة حالياً. يرجى المحاولة لاحقاً.',
};

const NO_REFRESH_CODES = new Set([SESSION_ABSENT, SESSION_EXPIRED]);

export function kindFor(code: string | undefined, status: number): ApiErrorKind {
  if (code) {
    if (code === SESSION_ABSENT) return 'forbidden';
    if (code === SESSION_EXPIRED) return 'revoked';
    if (code === UNSUPPORTED) return 'unsupported';
    if (code === BAD_GATEWAY) return 'other';
    if (code === ACCOUNT_BLOCKED) return 'blocked';
    if (code === INVALID_CREDENTIALS || code === ACCOUNT_INACTIVE || code === DEVICE_LIMIT_REACHED) {
      return 'validation';
    }
  }
  if (status === 429) return 'rate_limited';
  if (status === 404) return 'not_found';
  if (status === 403) return 'forbidden';
  if (status === 409) return 'conflict';
  if (status === 503) return 'unavailable';
  if (status === 401) return code && NO_REFRESH_CODES.has(code) ? 'revoked' : 'expired';
  if (status === 400 || status === 413 || status === 422) return 'validation';
  return 'other';
}

export function messageForProblem(problem: Problem): string {
  if (problem.code && CODE_MESSAGES[problem.code]) return CODE_MESSAGES[problem.code];

  const firstField = problem.fieldErrors
    ? Object.values(problem.fieldErrors).find((messages) => messages.length > 0)?.[0]
    : undefined;
  if (firstField) return firstField;

  const kind = problem.kind ?? kindFor(problem.code, problem.status);

  if (kind === 'rate_limited' && typeof problem.retryAfter === 'number' && problem.retryAfter > 0) {
    return `عدد كبير من المحاولات. يرجى الانتظار ${problem.retryAfter} ثانية ثم إعادة المحاولة.`;
  }

  if (kind !== 'other') return KIND_MESSAGES[kind];
  return STATUS_MESSAGES[problem.status] ?? GENERIC;
}

export function isApiError(e: unknown): e is ApiError {
  return e instanceof ApiError;
}

export function isBlockedError(e: unknown): e is ApiError {
  return isApiError(e) && e.kind === 'blocked';
}

function str(v: unknown): string | undefined {
  return typeof v === 'string' && v ? v : undefined;
}

function parseRetryAfter(headers: Headers | undefined): number | undefined {
  const raw = headers?.get('retry-after');
  if (!raw) return undefined;
  const seconds = Number(raw);
  if (Number.isFinite(seconds)) return Math.max(0, Math.round(seconds));
  const when = Date.parse(raw);
  if (Number.isNaN(when)) return undefined;
  return Math.max(0, Math.round((when - Date.now()) / 1000));
}

function fieldErrorsFrom(body: Record<string, unknown>): Record<string, string[]> | undefined {
  const raw = body.errors;
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const out: Record<string, string[]> = {};
  for (const [field, messages] of Object.entries(raw as Record<string, unknown>)) {
    if (Array.isArray(messages)) out[field] = messages.map(String).filter(Boolean);
    else if (typeof messages === 'string') out[field] = [messages];
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

export function problemFromApiError(body: unknown, status: number, headers?: Headers): Problem {
  let code: string | undefined;
  let message: string | undefined;
  let fieldErrors: Record<string, string[]> | undefined;
  let blocked: BlockedDetails | undefined;
  let data: Record<string, unknown> | undefined;

  if (body && typeof body === 'object') {
    const envelope = body as Record<string, unknown>;
    message = str(envelope.message);
    fieldErrors = fieldErrorsFrom(envelope);

    const raw = envelope.data;
    if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
      const d = raw as Record<string, unknown>;
      data = d;
      code = str(d.code);
      if (code === ACCOUNT_BLOCKED) {
        blocked = { blockedAt: str(d.blocked_at) ?? null, reason: str(d.reason) ?? null };
      }
    }
  }

  return {
    type: 'about:blank',
    title: message ?? `HTTP ${status}`,
    status,
    detail: message,
    code,
    kind: kindFor(code, status),
    retryAfter: parseRetryAfter(headers),
    fieldErrors,
    blocked,
    data,
  };
}

export const problemFromStrapiError = problemFromApiError;

export function apiError(
  code: string,
  status: number,
  message?: string,
  kind?: ApiErrorKind,
): ApiError {
  return new ApiError({
    type: 'about:blank',
    title: message ?? code,
    status,
    detail: message,
    code,
    kind: kind ?? kindFor(code, status),
  });
}

export function unsupportedError(feature: string): ApiError {
  return apiError(UNSUPPORTED, 501, `Not supported by this backend: ${feature}`, 'unsupported');
}
