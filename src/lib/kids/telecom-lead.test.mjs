import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildTelecomSheetPayload,
  isSheetWebhookConfigured,
  pushTelecomLeadToSheet,
  telecomLeadRequestSchema,
} from './telecom-lead.ts';

test('telecomLeadRequestSchema validates valid kids registration and rejects invalid age or email', () => {
  const valid = telecomLeadRequestSchema.safeParse({
    parentName: 'سارة العتيبي',
    email: 'Sara@Example.com',
    phone: '+966501234567',
    childName: 'ليان',
    childAge: 9,
    courseSlug: 'telecom-for-kids',
    courseTitle: 'هندسة الاتصالات المتكاملة للأطفال',
  });
  assert.equal(valid.success, true);

  const tooYoung = telecomLeadRequestSchema.safeParse({
    parentName: 'سارة العتيبي',
    email: 'sara@example.com',
    phone: '+966501234567',
    childAge: 5,
    courseTitle: 'هندسة الاتصالات',
  });
  assert.equal(tooYoung.success, false);

  const badEmail = telecomLeadRequestSchema.safeParse({
    parentName: 'سارة العتيبي',
    email: 'not-an-email',
    phone: '+966501234567',
    childAge: 10,
    courseTitle: 'هندسة الاتصالات',
  });
  assert.equal(badEmail.success, false);
});

test('buildTelecomSheetPayload normalizes email and maps all sheet columns', () => {
  const parsed = telecomLeadRequestSchema.parse({
    parentName: 'خالد السبيعي',
    email: 'Khaled@Example.COM',
    phone: '+966555000111',
    childName: 'عمر',
    childAge: 11,
    courseSlug: 'telecom-for-kids',
    courseTitle: 'هندسة الاتصالات المتكاملة للأطفال',
    landingPage: '/kids/landing/telecom',
    utmSource: 'meta',
    utmMedium: 'cpc',
    utmCampaign: 'kids-launch',
  });

  const payload = buildTelecomSheetPayload(
    parsed,
    'tk_123',
    '2026-12-29T18:00:00.000Z',
    'top-secret',
  );

  assert.equal(payload.submission_id, 'tk_123');
  assert.equal(payload.email, 'khaled@example.com');
  assert.equal(payload.child_age, 11);
  assert.equal(payload.utm_source, 'meta');
  assert.equal(payload.secret, 'top-secret');
});

test('isSheetWebhookConfigured requires https url and non-empty secret', () => {
  assert.equal(isSheetWebhookConfigured('https://script.google.com/macros/s/abc/exec', 'sec'), true);
  assert.equal(isSheetWebhookConfigured('http://script.google.com/macros/s/abc/exec', 'sec'), false);
  assert.equal(isSheetWebhookConfigured('https://script.google.com/macros/s/abc/exec', ''), false);
  assert.equal(isSheetWebhookConfigured(undefined, 'sec'), false);
});

test('pushTelecomLeadToSheet handles skipped, confirmed, http error, and network failure safely', async () => {
  const samplePayload = buildTelecomSheetPayload(
    telecomLeadRequestSchema.parse({
      parentName: 'نورة',
      email: 'noura@example.com',
      phone: '+966501112223',
      childAge: 8,
      courseTitle: 'هندسة الاتصالات المتكاملة للأطفال',
    }),
    'tk_456',
    '2026-12-29T18:00:00.000Z',
    'sec',
  );

  const skipped = await pushTelecomLeadToSheet({
    url: undefined,
    secret: undefined,
    payload: samplePayload,
  });
  assert.deepEqual(skipped, { synced: false, skipped: true, reason: 'not_configured' });

  const okResult = await pushTelecomLeadToSheet({
    url: 'https://script.google.com/macros/s/abc/exec',
    secret: 'sec',
    payload: samplePayload,
    fetchImpl: async () => new Response(JSON.stringify({ ok: true }), { status: 200 }),
  });
  assert.deepEqual(okResult, { synced: true });

  const httpFail = await pushTelecomLeadToSheet({
    url: 'https://script.google.com/macros/s/abc/exec',
    secret: 'sec',
    payload: samplePayload,
    fetchImpl: async () => new Response('fail', { status: 500 }),
  });
  assert.deepEqual(httpFail, { synced: false, reason: 'http_500' });

  const networkFail = await pushTelecomLeadToSheet({
    url: 'https://script.google.com/macros/s/abc/exec',
    secret: 'sec',
    payload: samplePayload,
    fetchImpl: async () => {
      throw new Error('offline');
    },
  });
  assert.deepEqual(networkFail, { synced: false, reason: 'network_error' });
});
