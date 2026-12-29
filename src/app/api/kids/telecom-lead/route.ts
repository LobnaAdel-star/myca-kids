import crypto from 'node:crypto';
import { errorResponse } from '@/lib/api/session';
import { refuseSessionPost } from '@/lib/api/session-origin';
import {
  buildTelecomFormSubmission,
  mycaFormsConfigFromEnv,
  pushTelecomLeadToForm,
  telecomLeadRequestSchema,
  type TelecomLeadRequest,
} from '@/lib/kids/telecom-lead';

/** Attribution stored with the submission (same keys the main site's own form sends). */
function leadMeta(input: TelecomLeadRequest): Record<string, string> {
  const meta: Record<string, string> = { landing_page: input.landingPage };
  if (input.utmSource) meta.utm_source = input.utmSource;
  if (input.utmMedium) meta.utm_medium = input.utmMedium;
  if (input.utmCampaign) meta.utm_campaign = input.utmCampaign;
  return meta;
}

export async function POST(request: Request): Promise<Response> {
  const refusal = refuseSessionPost(request.headers);
  if (refusal) return errorResponse(refusal.status, refusal.code, refusal.message);

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return errorResponse(400, 'ValidationError', 'Invalid request body');
  }

  const parsed = telecomLeadRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return errorResponse(422, 'ValidationError', 'Invalid registration fields');
  }

  const submissionId = `tk_${crypto.randomUUID()}`;

  if (parsed.data.website.trim().length > 0) {
    return Response.json({ ok: true, submissionId, synced: false, reason: 'honeypot' });
  }

  const result = await pushTelecomLeadToForm({
    ...mycaFormsConfigFromEnv(),
    data: buildTelecomFormSubmission(parsed.data),
    meta: leadMeta(parsed.data),
  });

  return Response.json({
    ok: true,
    submissionId,
    synced: result.synced,
    ...(result.reason ? { reason: result.reason } : {}),
  });
}
