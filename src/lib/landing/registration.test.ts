import assert from 'node:assert/strict';
import test from 'node:test';
// @ts-expect-error Node's type-strip runner requires the explicit TypeScript extension.
import { EMPTY_REGISTRATION, OPEN_ENROLMENT_REGISTRATION, STANDARD_REGISTRATION, registrationVariant, variantFor, startDateLabel, cartHasRoom, createSubmitGuard, hasRegistrationFields, isDuplicateLead, isValidPhone, leadAcknowledgement, registrationDetails, registrationFailure, registrationRoute, registrationSubmission, resolveRegistrationFormId, splitName, tokenIsStale, validateRegistration, REGISTRATION_FORM_FIELDS, type RegistrationOptions, type RegistrationValues } from './registration.ts';

const options: RegistrationOptions = {
  country: [{ value: 'egypt' }, { value: 'other' }],
  experience_level: [{ value: 'student' }],
  contact_method: [{ value: 'phone' }, { value: 'email' }],
};

const valid: RegistrationValues = {
  ...EMPTY_REGISTRATION,
  full_name: 'منى أحمد',
  email: 'mona@example.com',
  phone: '+966 500 000 000',
  country: 'egypt',
  experience_level: 'student',
  contact_method: 'phone',
  privacy_consent: true,
};

const guest = { guest: true };

test('a complete guest form validates', () => {
  assert.deepEqual(validateRegistration(valid, guest, options), {});
});

test('guest identity rules', () => {
  assert.equal(validateRegistration({ ...valid, full_name: ' a ' }, guest, options).full_name, true);
  assert.equal(validateRegistration({ ...valid, email: 'nope' }, guest, options).email, true);
  assert.equal(validateRegistration({ ...valid, email: 'a@b' }, guest, options).email, true);
});

test('phone needs a plus sign and 8 to 15 digits', () => {
  assert.equal(isValidPhone('+966500000000'), true);
  assert.equal(isValidPhone('0500000000'), false);
  assert.equal(isValidPhone('+1234567'), false);
  assert.equal(isValidPhone('+1234567890123456'), false);
  assert.equal(validateRegistration({ ...valid, phone: '' }, guest, options).phone, true);
});

test('the client phone rule matches the form field regex', () => {
  const server = /^\+(?:[\s-]*\d){8,15}[\s-]*$/;
  for (const phone of ['+966500000000', '+966 500 000 000', '+20-100-000-0000', '+1234567', '+1234567890123456', '0500000000', '+96650000000a']) {
    assert.equal(isValidPhone(phone), server.test(phone.trim()), phone);
  }
});

test('choices must be offered options and privacy consent is required', () => {
  const errors = validateRegistration({ ...valid, country: 'narnia', experience_level: '', contact_method: 'fax', privacy_consent: false }, guest, options);
  assert.deepEqual(Object.keys(errors).sort(), ['contact_method', 'country', 'experience_level', 'privacy_consent']);
  assert.deepEqual(validateRegistration({ ...valid, marketing_consent: false }, guest, options), {});
});

test('a signed-in student skips only the email check: name and phone may be edited', () => {
  const blank = { ...valid, full_name: '', email: '', phone: '' };
  assert.deepEqual(Object.keys(validateRegistration(blank, { guest: false }, options)), ['full_name', 'phone']);
  assert.deepEqual(validateRegistration({ ...valid, email: '' }, { guest: false }, options), {});
});

test('the submission carries every form field, a normalized email and the bootcamp slug', () => {
  const data = registrationSubmission({ ...valid, full_name: '  منى أحمد ', email: '  Mona@Example.COM ', phone: ' +966 500 000 000 ', marketing_consent: true }, 'telecom-bootcamp');
  assert.deepEqual(data, {
    full_name: 'منى أحمد',
    email: 'mona@example.com',
    phone: '+966 500 000 000',
    country: 'egypt',
    experience_level: 'student',
    contact_method: 'phone',
    privacy_consent: true,
    marketing_consent: true,
    bootcamp_slug: 'telecom-bootcamp',
  });
  assert.deepEqual(Object.keys(data).sort(), [...REGISTRATION_FORM_FIELDS].sort());
});

test('a form definition must contain every registration field', () => {
  assert.equal(hasRegistrationFields([...REGISTRATION_FORM_FIELDS, 'extra']), true);
  assert.equal(hasRegistrationFields(REGISTRATION_FORM_FIELDS.filter((id) => id !== 'bootcamp_slug')), false);
  assert.equal(hasRegistrationFields([]), false);
});

test('registration details match the checkout contract', () => {
  assert.deepEqual(registrationDetails({ ...valid, marketing_consent: true }), {
    country: 'egypt',
    experienceLevel: 'student',
    contactMethod: 'phone',
    marketingConsent: true,
    privacyConsent: true,
  });
});

const enrolmentOptions: RegistrationOptions = {
  qualification: [{ value: 'student' }, { value: 'bachelor' }],
  study_major: [{ value: 'telecommunications' }, { value: 'other' }],
  prior_experience: [{ value: 'weak' }, { value: 'basics' }, { value: 'intermediate' }, { value: 'advanced' }],
  goal: [{ value: 'job' }, { value: 'other' }],
  start_date: [{ value: '2026-12-20' }, { value: '2026-12-25' }, { value: '2027-01-01' }],
};
const enrolled: RegistrationValues = {
  ...EMPTY_REGISTRATION,
  full_name: 'منى أحمد علي',
  email: 'mona@example.com',
  phone: '+966 500 000 000',
  qualification: 'bachelor',
  study_major: 'telecommunications',
  prior_experience: 'basics',
  goal: 'job',
  start_date: '2026-12-25',
};

test('an open enrolment bootcamp uses its own variant', () => {
  assert.equal(registrationVariant({ startDates: ['2026-12-20'] }), OPEN_ENROLMENT_REGISTRATION);
  assert.equal(registrationVariant(null), STANDARD_REGISTRATION);
});

test('open enrolment asks for the bootcamp questions in order and no consent', () => {
  assert.deepEqual(OPEN_ENROLMENT_REGISTRATION.choiceFields, ['qualification', 'study_major', 'prior_experience', 'goal', 'start_date']);
  assert.equal(OPEN_ENROLMENT_REGISTRATION.consent, false);
  assert.deepEqual(validateRegistration(enrolled, guest, enrolmentOptions, OPEN_ENROLMENT_REGISTRATION), {});
  assert.deepEqual(
    Object.keys(validateRegistration(EMPTY_REGISTRATION, guest, enrolmentOptions, OPEN_ENROLMENT_REGISTRATION)).sort(),
    ['email', 'full_name', 'phone', 'qualification', 'start_date'],
  );
});

test('open enrolment questions accept only the offered answers', () => {
  assert.equal(validateRegistration({ ...enrolled, study_major: 'astronomy' }, guest, enrolmentOptions, OPEN_ENROLMENT_REGISTRATION).study_major, true);
  assert.equal(validateRegistration({ ...enrolled, prior_experience: 'maybe' }, guest, enrolmentOptions, OPEN_ENROLMENT_REGISTRATION).prior_experience, true);
  assert.equal(validateRegistration({ ...enrolled, goal: 'maybe' }, guest, enrolmentOptions, OPEN_ENROLMENT_REGISTRATION).goal, true);
});

test('a form offers only the bootcamp questions it defines, and still needs the base fields', () => {
  const legacy = ['full_name', 'email', 'phone', 'qualification', 'start_date', 'bootcamp_slug'];
  const legacyVariant = variantFor(OPEN_ENROLMENT_REGISTRATION, legacy);
  assert.deepEqual(legacyVariant.choiceFields, ['qualification', 'start_date']);
  assert.equal(hasRegistrationFields(legacy, legacyVariant), true);
  assert.equal(hasRegistrationFields(['full_name', 'email', 'bootcamp_slug'], variantFor(OPEN_ENROLMENT_REGISTRATION, legacy)), false);

  const questioned = [...legacy, 'study_major', 'prior_experience', 'goal'];
  assert.deepEqual(variantFor(OPEN_ENROLMENT_REGISTRATION, questioned), OPEN_ENROLMENT_REGISTRATION);
  assert.deepEqual(variantFor(STANDARD_REGISTRATION, []), STANDARD_REGISTRATION);
});

test('a form without a start date asks none and still registers', () => {
  const course = ['full_name', 'email', 'phone', 'qualification', 'study_major', 'prior_experience', 'goal', 'course_slug'];
  const variant = variantFor(registrationVariant({}, 'course'), course);
  assert.deepEqual(variant.choiceFields, ['qualification', 'study_major', 'prior_experience', 'goal']);
  assert.equal(hasRegistrationFields(course, variant), true);
  assert.equal('start_date' in registrationSubmission({ ...EMPTY_REGISTRATION, start_date: '2026-12-25' }, 'noc', variant, 'course'), false);
});

test('open enrolment accepts exactly one offered start date', () => {
  for (const start_date of ['2026-12-20', '2026-12-25', '2027-01-01']) {
    assert.deepEqual(validateRegistration({ ...enrolled, start_date }, guest, enrolmentOptions, OPEN_ENROLMENT_REGISTRATION), {});
  }
  assert.equal(validateRegistration({ ...enrolled, start_date: '2026-12-21' }, guest, enrolmentOptions, OPEN_ENROLMENT_REGISTRATION).start_date, true);
  assert.equal(validateRegistration({ ...enrolled, qualification: 'wizard' }, guest, enrolmentOptions, OPEN_ENROLMENT_REGISTRATION).qualification, true);
});

test('the open enrolment submission and checkout details carry the qualification and start date', () => {
  const data = registrationSubmission({ ...enrolled, email: ' Mona@Example.COM ' }, 'telecom-bootcamp', OPEN_ENROLMENT_REGISTRATION);
  assert.deepEqual(data, {
    full_name: 'منى أحمد علي',
    email: 'mona@example.com',
    phone: '+966 500 000 000',
    qualification: 'bachelor',
    study_major: 'telecommunications',
    prior_experience: 'basics',
    goal: 'job',
    start_date: '2026-12-25',
    bootcamp_slug: 'telecom-bootcamp',
  });
  assert.equal(hasRegistrationFields(Object.keys(data), OPEN_ENROLMENT_REGISTRATION), true);
  assert.equal(hasRegistrationFields(Object.keys(data)), false);
  assert.equal(hasRegistrationFields([...REGISTRATION_FORM_FIELDS], OPEN_ENROLMENT_REGISTRATION), false);
  assert.deepEqual(registrationDetails(enrolled, OPEN_ENROLMENT_REGISTRATION), { qualification: 'bachelor', startDate: '2026-12-25' });
});

test('start dates read the same in both languages', () => {
  assert.equal(startDateLabel('2026-12-20', 'البداية'), '20/12/2026 — البداية');
  assert.equal(startDateLabel('2027-01-01', 'Start'), '01/01/2027 — Start');
});

test('free and paid decisions branch to their own route', () => {
  assert.equal(registrationRoute('free'), 'free');
  assert.equal(registrationRoute('paid'), 'paid');
  assert.equal(registrationRoute('unavailable'), 'blocked');
  for (const kind of ['registered', 'pending', 'resume'] as const) assert.equal(registrationRoute(kind), 'existing');
});

test('names split into first and last', () => {
  assert.deepEqual(splitName('  منى  أحمد  علي '), { firstName: 'منى', lastName: 'أحمد علي' });
  assert.deepEqual(splitName('Mona'), { firstName: 'Mona' });
});

test('a known form id is used as is and a missing one is fetched fresh once', async () => {
  let calls = 0;
  const refetch = async () => {
    calls += 1;
    return 12;
  };
  assert.equal(await resolveRegistrationFormId(10, refetch), 10);
  assert.equal(calls, 0);
  assert.equal(await resolveRegistrationFormId(null, refetch), 12);
  assert.equal(calls, 1);
  assert.equal(await resolveRegistrationFormId(null, async () => null), null);
});

test('duplicate and already-submitted responses mean the lead exists', () => {
  assert.equal(isDuplicateLead('FORM_DUPLICATE'), true);
  assert.equal(isDuplicateLead('FORM_ALREADY_SUBMITTED'), true);
  assert.equal(isDuplicateLead('FORM_SPAM_BLOCKED'), false);
});

test('a duplicate is acknowledged as received only with evidence of this visitor’s earlier submit', () => {
  const none = { markerMatches: false, afterNetworkError: false };
  assert.equal(leadAcknowledgement('received', none), 'received');
  assert.equal(leadAcknowledgement('duplicate', none), 'already_received');
  assert.equal(leadAcknowledgement('duplicate', { ...none, markerMatches: true }), 'received');
  assert.equal(leadAcknowledgement('duplicate', { ...none, afterNetworkError: true }), 'received');
});

test('form tokens are refreshed after fifty minutes', () => {
  const minute = 60_000;
  assert.equal(tokenIsStale(0, 49 * minute), false);
  assert.equal(tokenIsStale(0, 50 * minute), true);
});

test('a full cart has room only for an item it already holds', () => {
  assert.equal(cartHasRoom(19, false, 20), true);
  assert.equal(cartHasRoom(20, false, 20), false);
  assert.equal(cartHasRoom(20, true, 20), true);
});

test('failures map to their message keys', () => {
  const signal = (status: number, code = '', fieldNames: string[] = []) => ({ status, code, fieldNames });
  assert.equal(registrationFailure(null), 'network');
  assert.equal(registrationFailure(signal(409, 'already_registered')), 'already_registered');
  assert.equal(registrationFailure(signal(422, 'already_registered')), 'already_registered');
  assert.equal(registrationFailure(signal(409, 'registration_unavailable')), 'unavailable');
  assert.equal(registrationFailure(signal(422, 'bootcamp_unavailable')), 'unavailable');
  assert.equal(registrationFailure(signal(422, 'phone_required')), 'phone_required');
  assert.equal(registrationFailure(signal(422, 'FORM_SPAM_BLOCKED')), 'spam_blocked');
  assert.equal(registrationFailure(signal(422, 'FORM_TOKEN_EXPIRED', ['form_token'])), 'token_expired');
  assert.equal(registrationFailure(signal(422, 'FORM_TOKEN_INVALID')), 'token_expired');
  assert.equal(registrationFailure(signal(422, 'ValidationError', ['phone'])), 'invalid_phone');
  assert.equal(registrationFailure(signal(422, 'FORM_EMAIL_NOT_ALLOWED', ['email'])), 'invalid_details');
  assert.equal(registrationFailure(signal(422)), 'generic');
  assert.equal(registrationFailure(signal(429, 'FORM_RATE_LIMITED')), 'rate_limited');
  assert.equal(registrationFailure(signal(401)), 'session_ended');
  assert.equal(registrationFailure(signal(500)), 'generic');
});

test('the submit guard admits one run at a time', () => {
  const guard = createSubmitGuard();
  assert.equal(guard.enter(), true);
  assert.equal(guard.enter(), false);
  guard.leave();
  assert.equal(guard.enter(), true);
});

test('an open enrolment course asks the same questions as a bootcamp and transmits course_slug', () => {
  const variant = registrationVariant({ startDates: ['2026-12-20'], qualifications: ['bachelor'] }, 'course');
  assert.equal(variant.consent, false);
  assert.deepEqual(variant.choiceFields, OPEN_ENROLMENT_REGISTRATION.choiceFields);
  assert.equal(variant.formFields.includes('bootcamp_slug'), false);
  assert.equal(variant.formFields.includes('course_slug'), true);
  assert.equal(hasRegistrationFields(variant.formFields, variant), true);
  const open = { ...valid, qualification: 'bachelor', study_major: 'computing', prior_experience: 'basics', goal: 'job', start_date: '2026-12-20' };
  assert.deepEqual(registrationSubmission(open, 'دورة-pmp', variant, 'course'), {
    full_name: valid.full_name,
    email: valid.email,
    phone: valid.phone,
    qualification: 'bachelor',
    study_major: 'computing',
    prior_experience: 'basics',
    goal: 'job',
    start_date: '2026-12-20',
    course_slug: 'دورة-pmp',
  });
});

test('course registration uses the standard fields and only transmits course_slug', () => {
  const variant = registrationVariant(null, 'course');
  assert.equal(hasRegistrationFields(variant.formFields, variant), true);
  assert.equal(hasRegistrationFields(REGISTRATION_FORM_FIELDS, variant), false);
  assert.deepEqual(validateRegistration(valid, guest, options, variant), {});
  assert.deepEqual(registrationSubmission(valid, 'دورة-pmp', variant, 'course'), {
    full_name: valid.full_name,
    email: valid.email,
    phone: valid.phone,
    course_slug: 'دورة-pmp',
    country: valid.country,
    experience_level: valid.experience_level,
    contact_method: valid.contact_method,
    privacy_consent: true,
    marketing_consent: false,
  });
});

test('major, experience and goal are optional: left empty they pass and are not sent', () => {
  const skipped = { ...enrolled, study_major: '', prior_experience: '', goal: '' };
  assert.deepEqual(validateRegistration(skipped, guest, enrolmentOptions, OPEN_ENROLMENT_REGISTRATION), {});
  const sent = registrationSubmission(skipped, 'network', OPEN_ENROLMENT_REGISTRATION);
  assert.equal('study_major' in sent || 'prior_experience' in sent || 'goal' in sent, false);
  assert.equal(validateRegistration({ ...skipped, qualification: '' }, guest, enrolmentOptions, OPEN_ENROLMENT_REGISTRATION).qualification, true);
});
