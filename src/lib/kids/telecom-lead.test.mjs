import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildTelecomFormSubmission,
  FORM_MINIMUM_SUBMIT_SECONDS,
  formTokenStartedAtMs,
  MAX_SUBMIT_DELAY_MS,
  MYCA_FORMS_API_BASE_DEFAULT,
  MYCA_KIDS_FORM_ID_DEFAULT,
  mycaFormsConfigFromEnv,
  mycaFormsTarget,
  pushTelecomLeadToForm,
  submitDelayMs,
  telecomLeadRequestSchema,
} from './telecom-lead.ts';

const lead = telecomLeadRequestSchema.parse({
  parentName: 'سارة العتيبي',
  email: 'Sara@Example.com',
  phone: '+966501234567',
  childName: 'ليان',
  childAge: 9,
  courseSlug: 'telecom-for-kids',
  courseTitle: 'هندسة الاتصالات المتكاملة للأطفال',
  contactConsent: true,
});

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

/** The backend's form token: base64(formId|issued|started|signature), times in seconds. */
function formToken(startedSeconds, formId = 21) {
  return Buffer.from(`${formId}|${startedSeconds}|${startedSeconds}|deadbeef`).toString('base64');
}

function formOk(token = formToken(1000)) {
  return jsonResponse({ success: true, data: { form_token: token } });
}

const noWait = async () => {};

function push(overrides = {}) {
  return pushTelecomLeadToForm({
    base: 'https://my-communication.com',
    formId: '21',
    data: buildTelecomFormSubmission(lead),
    sleep: noWait,
    ...overrides,
  });
}

test('telecomLeadRequestSchema validates a kids registration and rejects a bad age or email', () => {
  assert.equal(telecomLeadRequestSchema.safeParse({ ...lead }).success, true);

  assert.equal(telecomLeadRequestSchema.safeParse({ ...lead, childAge: 5 }).success, false);
  assert.equal(
    telecomLeadRequestSchema.safeParse({ ...lead, email: 'not-an-email' }).success,
    false,
  );
});

test('telecomLeadRequestSchema takes consent from the request and rejects a missing or false one', () => {
  assert.equal(telecomLeadRequestSchema.parse({ ...lead }).contactConsent, true);

  const { contactConsent: _omitted, ...withoutConsent } = lead;
  assert.equal(telecomLeadRequestSchema.safeParse(withoutConsent).success, false);
  assert.equal(
    telecomLeadRequestSchema.safeParse({ ...lead, contactConsent: false }).success,
    false,
  );
});

test('buildTelecomFormSubmission maps the lead onto the form fields', () => {
  assert.deepEqual(buildTelecomFormSubmission(lead), {
    full_name: 'سارة العتيبي',
    phone: '+966501234567',
    email: 'sara@example.com',
    child_name: 'ليان',
    child_age: 9,
    contact_consent: true,
    course_slug: 'telecom-for-kids',
  });
});

test('mycaFormsConfigFromEnv falls back to the built-in defaults when no env is set', () => {
  const expected = { base: MYCA_FORMS_API_BASE_DEFAULT, formId: MYCA_KIDS_FORM_ID_DEFAULT };

  assert.deepEqual(mycaFormsConfigFromEnv({}), expected);
  assert.deepEqual(
    mycaFormsConfigFromEnv({ MYCA_FORMS_API_BASE: '  ', MYCA_KIDS_FORM_ID: '' }),
    expected,
  );
  assert.equal(expected.base, 'https://my-communication.com');
  assert.equal(expected.formId, '21');
});

test('mycaFormsConfigFromEnv lets the env override the defaults', () => {
  assert.deepEqual(
    mycaFormsConfigFromEnv({
      MYCA_FORMS_API_BASE: 'https://staging.example.com/',
      MYCA_KIDS_FORM_ID: '7',
    }),
    { base: 'https://staging.example.com/', formId: '7' },
  );
});

test('mycaFormsTarget rejects an unusable base or form id', () => {
  assert.deepEqual(mycaFormsTarget('https://my-communication.com/', '21'), {
    base: 'https://my-communication.com',
    formId: '21',
  });
  assert.equal(mycaFormsTarget('my-communication.com', '21'), null);
  assert.equal(mycaFormsTarget('https://my-communication.com', 'kids'), null);
  assert.equal(mycaFormsTarget(undefined, '21'), null);
  assert.equal(mycaFormsTarget('https://my-communication.com', undefined), null);
});

test('formTokenStartedAtMs reads the render time and gives up on a token it cannot parse', () => {
  assert.equal(formTokenStartedAtMs(formToken(1000)), 1_000_000);
  assert.equal(formTokenStartedAtMs('token-abc'), null);
  assert.equal(formTokenStartedAtMs(''), null);
  assert.equal(formTokenStartedAtMs(Buffer.from('21|1000|oops|sig').toString('base64')), null);
  assert.equal(formTokenStartedAtMs(Buffer.from('21|1000').toString('base64')), null);
});

test('submitDelayMs waits only for the rest of the minimum delay, capped and never negative', () => {
  const minimum = FORM_MINIMUM_SUBMIT_SECONDS * 1000;

  assert.equal(minimum, MAX_SUBMIT_DELAY_MS);
  // Just rendered: the whole delay is still owed.
  assert.equal(submitDelayMs(formToken(1000), 1_000_000), minimum);
  // Half of it has passed.
  assert.equal(submitDelayMs(formToken(1000), 1_001_000), 1000);
  // Long enough: nothing to wait for.
  assert.equal(submitDelayMs(formToken(1000), 1_030_000), 0);
  // A clock behind the token's render time still waits, but no longer than the cap.
  assert.equal(submitDelayMs(formToken(1000), 900_000), minimum);
  // An unreadable token falls back to the full delay.
  assert.equal(submitDelayMs('token-abc', 1_000_000), minimum);
  // A larger configured minimum is still capped.
  assert.equal(submitDelayMs(formToken(1000), 1_000_000, 30), MAX_SUBMIT_DELAY_MS);
});

test('a fresh form token holds the submit back by the minimum delay before posting', async () => {
  const waits = [];
  const order = [];
  const result = await push({
    now: () => 1_000_000,
    sleep: async (ms) => {
      waits.push(ms);
      order.push(`sleep ${ms}`);
    },
    fetchImpl: async (_url, init) => {
      order.push(String(init?.method));
      return init?.method === 'GET' ? formOk(formToken(1000)) : jsonResponse({ success: true });
    },
  });

  assert.deepEqual(result, { synced: true });
  assert.deepEqual(waits, [2000]);
  assert.deepEqual(order, ['GET', 'sleep 2000', 'POST']);
});

test('a token rendered long enough ago submits with no wait at all', async () => {
  const waits = [];
  const result = await push({
    now: () => 1_030_000,
    sleep: async (ms) => {
      waits.push(ms);
    },
    fetchImpl: async (_url, init) =>
      init?.method === 'GET' ? formOk(formToken(1000)) : jsonResponse({ success: true }),
  });

  assert.deepEqual(result, { synced: true });
  assert.deepEqual(waits, []);
});

test('a token that cannot be read falls back to the full delay', async () => {
  const waits = [];
  const result = await push({
    now: () => 1_000_000,
    sleep: async (ms) => {
      waits.push(ms);
    },
    fetchImpl: async (_url, init) =>
      init?.method === 'GET' ? formOk('token-abc') : jsonResponse({ success: true }),
  });

  assert.deepEqual(result, { synced: true });
  assert.deepEqual(waits, [2000]);
});

test('with no env the lead is submitted to the default form endpoint', async () => {
  const seen = [];
  const result = await push({
    ...mycaFormsConfigFromEnv({}),
    fetchImpl: async (url, init) => {
      seen.push(`${init?.method} ${url}`);
      return init?.method === 'GET' ? formOk() : jsonResponse({ success: true });
    },
  });

  assert.deepEqual(result, { synced: true });
  assert.deepEqual(seen, [
    'GET https://my-communication.com/api/v1/forms/21',
    'POST https://my-communication.com/api/v1/forms/21/submit',
  ]);
});

test('with env set the lead goes to the override endpoint', async () => {
  const seen = [];
  const result = await push({
    ...mycaFormsConfigFromEnv({
      MYCA_FORMS_API_BASE: 'https://staging.example.com',
      MYCA_KIDS_FORM_ID: '7',
    }),
    fetchImpl: async (url, init) => {
      seen.push(`${init?.method} ${url}`);
      return init?.method === 'GET' ? formOk() : jsonResponse({ success: true });
    },
  });

  assert.deepEqual(result, { synced: true });
  assert.deepEqual(seen, [
    'GET https://staging.example.com/api/v1/forms/7',
    'POST https://staging.example.com/api/v1/forms/7/submit',
  ]);
});

test('a successful submit sends the form token and every mapped field', async () => {
  const bodies = [];
  const result = await push({
    meta: { landing_page: '/kids/landing/telecom', utm_source: 'meta' },
    fetchImpl: async (_url, init) => {
      if (init?.method === 'POST') bodies.push(JSON.parse(String(init.body)));
      return init?.method === 'GET' ? formOk() : jsonResponse({ success: true });
    },
  });

  assert.deepEqual(result, { synced: true });
  assert.equal(bodies.length, 1);
  assert.equal(bodies[0].form_token, formToken(1000));
  assert.deepEqual(bodies[0].data, buildTelecomFormSubmission(lead));
  assert.equal(bodies[0].meta.utm_source, 'meta');
  assert.equal(bodies[0]._anti_spam.honeypot, '');
});

test('an unusable config is skipped without any network call', async () => {
  let called = false;
  const result = await push({
    base: 'my-communication.com',
    fetchImpl: async () => {
      called = true;
      return jsonResponse({ success: true });
    },
  });

  assert.deepEqual(result, { synced: false, skipped: true, reason: 'not_configured' });
  assert.equal(called, false);
});

test('form fetch and submit failures come back as a reason instead of throwing', async () => {
  const fetchFail = await push({
    fetchImpl: async () => new Response('nope', { status: 404 }),
  });
  assert.deepEqual(fetchFail, { synced: false, reason: 'form_fetch_http_404' });

  const noToken = await push({
    fetchImpl: async () => jsonResponse({ success: true, data: {} }),
  });
  assert.deepEqual(noToken, { synced: false, reason: 'form_token_missing' });

  const submitFail = await push({
    fetchImpl: async (_url, init) =>
      init?.method === 'GET' ? formOk() : new Response('boom', { status: 500 }),
  });
  assert.deepEqual(submitFail, { synced: false, reason: 'submit_http_500' });

  const networkFail = await push({
    fetchImpl: async () => {
      throw new Error('offline');
    },
  });
  assert.deepEqual(networkFail, { synced: false, reason: 'network_error' });
});

test('an unconfirmed reply is reported instead of counting as synced', async () => {
  const unconfirmed = await push({
    fetchImpl: async (_url, init) =>
      init?.method === 'GET' ? formOk() : jsonResponse({ success: false }),
  });

  assert.deepEqual(unconfirmed, { synced: false, reason: 'unconfirmed' });
});

test('a slow backend gives up after the timeout instead of hanging', async () => {
  const formTimeout = await push({
    fetchImpl: () => new Promise(() => {}),
    timeoutMs: 20,
  });
  assert.deepEqual(formTimeout, { synced: false, reason: 'timeout' });

  const submitTimeout = await push({
    fetchImpl: async (_url, init) => (init?.method === 'GET' ? formOk() : new Promise(() => {})),
    timeoutMs: 20,
  });
  assert.deepEqual(submitTimeout, { synced: false, reason: 'timeout' });
});

test('a failing wait does not stop the submit', async () => {
  const result = await push({
    now: () => 1_000_000,
    sleep: async () => {
      throw new Error('timer exploded');
    },
    fetchImpl: async (_url, init) =>
      init?.method === 'GET' ? formOk(formToken(1000)) : jsonResponse({ success: true }),
  });

  assert.deepEqual(result, { synced: true });
});
