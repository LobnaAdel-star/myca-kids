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
  landingPage: z.string().trim().max(300).optional().default('/kids/landing/telecom'),
  utmSource: z.string().trim().max(120).optional().default(''),
  utmMedium: z.string().trim().max(120).optional().default(''),
  utmCampaign: z.string().trim().max(120).optional().default(''),
  website: z.string().max(120).optional().default(''),
});

export type TelecomLeadRequest = z.infer<typeof telecomLeadRequestSchema>;

export interface TelecomSheetPayload {
  submission_id: string;
  submitted_at: string;
  parent_name: string;
  email: string;
  phone: string;
  child_name: string;
  child_age: number;
  course_slug: string;
  course_title: string;
  landing_page: string;
  utm_source: string;
  utm_medium: string;
  utm_campaign: string;
  secret: string;
}

export function buildTelecomSheetPayload(
  input: TelecomLeadRequest,
  submissionId: string,
  submittedAt: string,
  secret: string,
): TelecomSheetPayload {
  return {
    submission_id: submissionId,
    submitted_at: submittedAt,
    parent_name: input.parentName,
    email: input.email.toLowerCase(),
    phone: input.phone,
    child_name: input.childName,
    child_age: input.childAge,
    course_slug: input.courseSlug,
    course_title: input.courseTitle,
    landing_page: input.landingPage,
    utm_source: input.utmSource,
    utm_medium: input.utmMedium,
    utm_campaign: input.utmCampaign,
    secret,
  };
}

export interface SheetPushResult {
  synced: boolean;
  skipped?: boolean;
  reason?: string;
}

export function isSheetWebhookConfigured(url: string | undefined, secret: string | undefined): boolean {
  return Boolean(url && url.startsWith('https://') && secret && secret.trim().length > 0);
}

export async function pushTelecomLeadToSheet(params: {
  url: string | undefined;
  secret: string | undefined;
  payload: TelecomSheetPayload;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}): Promise<SheetPushResult> {
  const { url, secret, payload, fetchImpl = fetch, timeoutMs = 8000 } = params;

  if (!isSheetWebhookConfigured(url, secret) || !url) {
    return { synced: false, skipped: true, reason: 'not_configured' };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetchImpl(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    if (!response.ok) {
      return { synced: false, reason: `http_${response.status}` };
    }

    const body = (await response.json().catch(() => null)) as { ok?: unknown } | null;
    if (body && body.ok === true) {
      return { synced: true };
    }

    return { synced: false, reason: 'unconfirmed' };
  } catch {
    return { synced: false, reason: 'network_error' };
  } finally {
    clearTimeout(timer);
  }
}
