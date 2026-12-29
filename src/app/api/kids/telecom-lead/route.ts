import crypto from 'node:crypto';
import { errorResponse } from '@/lib/api/session';
import { refuseSessionPost } from '@/lib/api/session-origin';
import {
  buildTelecomSheetPayload,
  pushTelecomLeadToSheet,
  telecomLeadRequestSchema,
} from '@/lib/kids/telecom-lead';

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
    return Response.json({ ok: true, submissionId, synced: false, skipped: true });
  }

  const url = process.env.KIDS_TELECOM_SHEET_URL?.trim();
  const secret = process.env.KIDS_TELECOM_SHEET_SECRET?.trim() ?? '';
  const payload = buildTelecomSheetPayload(
    parsed.data,
    submissionId,
    new Date().toISOString(),
    secret,
  );

  const result = await pushTelecomLeadToSheet({ url, secret, payload });

  return Response.json({
    ok: true,
    submissionId,
    synced: result.synced,
    skipped: result.skipped ?? false,
  });
}
