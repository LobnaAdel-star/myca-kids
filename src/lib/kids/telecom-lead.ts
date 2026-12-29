import { z } from 'zod';

const PHONE_REGEX = /^[+\d][\d\s-]{6,20}$/;

export const telecomLeadRequestSchema = z.object({
  parentName: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(160),
  phone: z
    .string()
    .trim()
    .refine((value) => PHONE_REGEX.test(value), { message: 'Invalid phone number' }),
  childName: z.string().trim().max(120).optional().default(''),
  childAge: z.number().int().min(6).max(12),
  courseSlug: z.string().trim().min(1).max(120).default('telecom-for-kids'),
  courseTitle: z.string().trim().min(1).max(200),
  contactConsent: z.literal(true),
  landingPage: z.string().trim().max(300).optional().default('/kids/landing/telecom'),
  utmSource: z.string().trim().max(120).optional().default(''),
  utmMedium: z.string().trim().max(120).optional().default(''),
  utmCampaign: z.string().trim().max(120).optional().default(''),
  website: z.string().max(120).optional().default(''),
});

export type TelecomLeadRequest = z.infer<typeof telecomLeadRequestSchema>;

/**
 * The form's minimum submit delay: the backend rejects a submit that arrives sooner than this after
 * the form was rendered (FORM_SPAM_BLOCKED). A registration is never held back longer than the cap.
 */
export const FORM_MINIMUM_SUBMIT_SECONDS = 2;
export const MAX_SUBMIT_DELAY_MS = 2000;

/** The my-communication form that stores kids landing leads. */
export const MYCA_FORMS_API_BASE_DEFAULT = 'https://my-communication.com';
export const MYCA_KIDS_FORM_ID_DEFAULT = '21';

export interface TelecomFormSubmission {
  full_name: string;
  phone: string;
  email: string;
  child_name: string;
  child_age: number;
  contact_consent: boolean;
  course_slug: string;
}

export function buildTelecomFormSubmission(input: TelecomLeadRequest): TelecomFormSubmission {
  return {
    full_name: input.parentName,
    phone: input.phone,
    email: input.email.toLowerCase(),
    child_name: input.childName,
    child_age: input.childAge,
    contact_consent: input.contactConsent,
    course_slug: input.courseSlug,
  };
}

/**
 * Where the lead is submitted. The env wins when it is set, otherwise the defaults apply, so the
 * path works after a deploy with no configuration at all.
 */
export function mycaFormsConfigFromEnv(
  env: Record<string, string | undefined> = process.env,
): { base: string; formId: string } {
  return {
    base: env.MYCA_FORMS_API_BASE?.trim() || MYCA_FORMS_API_BASE_DEFAULT,
    formId: env.MYCA_KIDS_FORM_ID?.trim() || MYCA_KIDS_FORM_ID_DEFAULT,
  };
}

/** Normalized forms API target, or null when the configured base/form id is unusable. */
export function mycaFormsTarget(
  base: string | undefined,
  formId: string | undefined,
): { base: string; formId: string } | null {
  const normalizedBase = base?.trim().replace(/\/+$/, '') ?? '';
  const normalizedFormId = formId?.trim() ?? '';
  if (!/^https?:\/\/[^\s]+$/.test(normalizedBase)) return null;
  if (!/^\d+$/.test(normalizedFormId)) return null;
  return { base: normalizedBase, formId: normalizedFormId };
}

/**
 * When the form was rendered, from its token (`base64(formId|issued|started|signature)`, seconds).
 * Null when the token cannot be read, so the caller falls back to the full delay.
 */
export function formTokenStartedAtMs(token: string): number | null {
  const parts = Buffer.from(token, 'base64').toString('utf8').split('|');
  if (parts.length !== 4) return null;
  const started = Number(parts[2]);
  if (!Number.isInteger(started) || started <= 0) return null;
  return started * 1000;
}

/**
 * How long to wait before submitting: what is left of the minimum submit delay, never more than the
 * cap, and nothing at all once enough time has passed.
 */
export function submitDelayMs(
  token: string,
  nowMs: number,
  minimumSeconds: number = FORM_MINIMUM_SUBMIT_SECONDS,
): number {
  const cap = Math.max(0, Math.min(Math.floor(minimumSeconds * 1000), MAX_SUBMIT_DELAY_MS));
  const startedAt = formTokenStartedAtMs(token);
  if (startedAt === null) return cap;
  return Math.max(0, Math.min(cap, startedAt + cap - nowMs));
}

export interface LeadPushResult {
  synced: boolean;
  skipped?: boolean;
  reason?: string;
}

function defaultSleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Aborts the request and gives up after `timeoutMs`, so a slow backend can never hang the response. */
async function fetchWithTimeout(
  fetchImpl: typeof fetch,
  url: string,
  init: RequestInit,
  timeoutMs: number,
): Promise<Response> {
  const controller = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      controller.abort();
      reject(new Error('timeout'));
    }, timeoutMs);
  });

  try {
    return await Promise.race([fetchImpl(url, { ...init, signal: controller.signal }), timeout]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function isTimeoutError(error: unknown): boolean {
  return error instanceof Error && error.message === 'timeout';
}

/**
 * Submits the lead to the my-communication form so it is stored in the backend database and shows
 * up in the form submissions. Best effort: never throws, and the registration flow keeps going
 * when it fails.
 */
export async function pushTelecomLeadToForm(params: {
  base: string | undefined;
  formId: string | undefined;
  data: TelecomFormSubmission;
  meta?: Record<string, string>;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
  minimumSubmitSeconds?: number;
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
}): Promise<LeadPushResult> {
  const {
    data,
    meta,
    fetchImpl = fetch,
    timeoutMs = 8000,
    minimumSubmitSeconds = FORM_MINIMUM_SUBMIT_SECONDS,
    now = Date.now,
    sleep = defaultSleep,
  } = params;

  const target = mycaFormsTarget(params.base, params.formId);
  if (!target) {
    return { synced: false, skipped: true, reason: 'not_configured' };
  }

  const apiBase = `${target.base}/api/v1/forms/${target.formId}`;

  let formToken: string;
  try {
    const formResponse = await fetchWithTimeout(
      fetchImpl,
      apiBase,
      { method: 'GET', headers: { Accept: 'application/json' } },
      timeoutMs,
    );
    if (!formResponse.ok) {
      return { synced: false, reason: `form_fetch_http_${formResponse.status}` };
    }
    const formBody = (await formResponse.json().catch(() => null)) as
      | { data?: { form_token?: unknown } }
      | null;
    const token = formBody?.data?.form_token;
    if (typeof token !== 'string' || token.length === 0) {
      return { synced: false, reason: 'form_token_missing' };
    }
    formToken = token;
  } catch (error: unknown) {
    return { synced: false, reason: isTimeoutError(error) ? 'timeout' : 'network_error' };
  }

  const delayMs = submitDelayMs(formToken, now(), minimumSubmitSeconds);
  if (delayMs > 0) {
    await sleep(delayMs).catch(() => undefined);
  }

  try {
    const submitResponse = await fetchWithTimeout(
      fetchImpl,
      `${apiBase}/submit`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          form_token: formToken,
          data,
          meta: meta ?? {},
          _anti_spam: { honeypot: '' },
        }),
      },
      timeoutMs,
    );

    if (!submitResponse.ok) {
      return { synced: false, reason: `submit_http_${submitResponse.status}` };
    }

    const submitBody = (await submitResponse.json().catch(() => null)) as
      | { success?: unknown }
      | null;
    if (submitBody && submitBody.success === true) {
      return { synced: true };
    }

    return { synced: false, reason: 'unconfirmed' };
  } catch (error: unknown) {
    return { synced: false, reason: isTimeoutError(error) ? 'timeout' : 'network_error' };
  }
}
