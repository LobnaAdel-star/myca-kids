import type { RegistrationCta } from '../../components/bootcamps/registrationCta';
import type { LandingPageKind } from '../cms/types';
import type { BootcampRegistrationDetails } from '../cart/types';

export const REGISTRATION_CHOICE_FIELDS = ['country', 'experience_level', 'contact_method'] as const;

export const OPEN_ENROLMENT_ANSWER_OPTIONS = {
  study_major: ['telecommunications', 'computing', 'electrical', 'science', 'commerce', 'other'],
  prior_experience: ['weak', 'basics', 'intermediate', 'advanced'],
  goal: ['job', 'promotion', 'university', 'other'],
} as const;

export type OpenEnrolmentAnswerField = keyof typeof OPEN_ENROLMENT_ANSWER_OPTIONS;

export function isOptionalAnswer(field: string): field is OpenEnrolmentAnswerField {
  return field in OPEN_ENROLMENT_ANSWER_OPTIONS;
}
export const OPEN_ENROLMENT_CHOICE_FIELDS = ['qualification', 'study_major', 'prior_experience', 'goal', 'start_date'] as const;

export type StandardChoiceField = (typeof REGISTRATION_CHOICE_FIELDS)[number];
export type RegistrationChoiceField = StandardChoiceField | (typeof OPEN_ENROLMENT_CHOICE_FIELDS)[number] | OpenEnrolmentAnswerField;
export type RegistrationField = 'full_name' | 'email' | 'phone' | RegistrationChoiceField | 'privacy_consent';

export interface RegistrationValues {
  full_name: string;
  email: string;
  phone: string;
  country: string;
  experience_level: string;
  contact_method: string;
  qualification: string;
  study_major: string;
  prior_experience: string;
  goal: string;
  start_date: string;
  privacy_consent: boolean;
  marketing_consent: boolean;
}

export type RegistrationErrors = Partial<Record<RegistrationField, true>>;
export type RegistrationOptions = Partial<Record<RegistrationChoiceField, readonly { value: string }[]>>;

export interface RegistrationAccount {
  /** Not signed in: the email is typed, so it is checked too. */
  guest: boolean;
}

export const EMPTY_REGISTRATION: RegistrationValues = {
  full_name: '',
  email: '',
  phone: '',
  country: '',
  experience_level: '',
  contact_method: '',
  qualification: '',
  study_major: '',
  prior_experience: '',
  goal: '',
  start_date: '',
  privacy_consent: false,
  marketing_consent: false,
};

export const REGISTRATION_FORM_FIELDS = [
  'full_name',
  'email',
  'phone',
  'country',
  'experience_level',
  'contact_method',
  'privacy_consent',
  'marketing_consent',
  'bootcamp_slug',
] as const;

export interface RegistrationVariant {
  choiceFields: readonly RegistrationChoiceField[];
  formFields: readonly string[];
  consent: boolean;
}

export const STANDARD_REGISTRATION: RegistrationVariant = {
  choiceFields: REGISTRATION_CHOICE_FIELDS,
  formFields: REGISTRATION_FORM_FIELDS,
  consent: true,
};

export const OPEN_ENROLMENT_REGISTRATION: RegistrationVariant = {
  choiceFields: OPEN_ENROLMENT_CHOICE_FIELDS,
  formFields: ['full_name', 'email', 'phone', ...OPEN_ENROLMENT_CHOICE_FIELDS, 'bootcamp_slug'],
  consent: false,
};

const COURSE_REGISTRATION: RegistrationVariant = {
  ...STANDARD_REGISTRATION,
  formFields: REGISTRATION_FORM_FIELDS.map((id) => id === 'bootcamp_slug' ? 'course_slug' : id),
};

const OPEN_ENROLMENT_COURSE_REGISTRATION: RegistrationVariant = {
  choiceFields: OPEN_ENROLMENT_CHOICE_FIELDS,
  formFields: ['full_name', 'email', 'phone', ...OPEN_ENROLMENT_CHOICE_FIELDS, 'course_slug'],
  consent: false,
};

/** Questions asked only when the form definition carries them (the course form has no start date). */
const OPTIONAL_FIELD_IDS: readonly string[] = [...Object.keys(OPEN_ENROLMENT_ANSWER_OPTIONS), 'start_date'];

export function variantFor(variant: RegistrationVariant, definitionFieldIds: readonly string[]): RegistrationVariant {
  const offered = (id: string) => !OPTIONAL_FIELD_IDS.includes(id) || definitionFieldIds.includes(id);
  return { ...variant, choiceFields: variant.choiceFields.filter(offered), formFields: variant.formFields.filter(offered) };
}

export function registrationVariant(openEnrolment: object | null, kind: LandingPageKind = 'bootcamp'): RegistrationVariant {
  if (kind === 'course') return openEnrolment ? OPEN_ENROLMENT_COURSE_REGISTRATION : COURSE_REGISTRATION;
  return openEnrolment ? OPEN_ENROLMENT_REGISTRATION : STANDARD_REGISTRATION;
}

export function formatStartDate(isoDate: string): string {
  const [year, month, day] = isoDate.split('-');
  return `${day}/${month}/${year}`;
}

export function startDateLabel(isoDate: string, suffix: string): string {
  return `${formatStartDate(isoDate)} — ${suffix}`;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE = /^\+[\d\s-]+$/;
const MAX_TEXT = 190;

function digitCount(value: string): number {
  return value.replace(/\D/g, '').length;
}

export function isValidPhone(value: string): boolean {
  const phone = value.trim();
  return PHONE.test(phone) && digitCount(phone) >= 8 && digitCount(phone) <= 15;
}

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

export function validateRegistration(
  values: RegistrationValues,
  account: RegistrationAccount,
  options: RegistrationOptions,
  variant: RegistrationVariant = STANDARD_REGISTRATION,
): RegistrationErrors {
  const errors: RegistrationErrors = {};
  // Name and phone are checked for everyone (a signed-in visitor may edit them); the email of
  // a signed-in visitor is the account's own and is not.
  const name = values.full_name.trim();
  if (name.length < 2 || name.length > MAX_TEXT) errors.full_name = true;
  if (account.guest && (!EMAIL.test(values.email.trim()) || values.email.trim().length > MAX_TEXT)) errors.email = true;
  if (!isValidPhone(values.phone)) errors.phone = true;
  for (const field of variant.choiceFields) {
    if (isOptionalAnswer(field) && values[field] === '') continue;
    if (!(options[field] ?? []).some((option) => option.value === values[field])) errors[field] = true;
  }
  if (variant.consent && !values.privacy_consent) errors.privacy_consent = true;
  return errors;
}

function answersOf(values: RegistrationValues, variant: RegistrationVariant): Record<string, string> {
  return Object.fromEntries(
    variant.choiceFields.filter((field) => !(isOptionalAnswer(field) && values[field] === '')).map((field) => [field, values[field]]),
  );
}

export function registrationSubmission(
  values: RegistrationValues,
  slug: string,
  variant: RegistrationVariant = STANDARD_REGISTRATION,
  kind: LandingPageKind = 'bootcamp',
): Record<string, string | boolean> {
  const identity = {
    full_name: values.full_name.trim(),
    email: normalizeEmail(values.email),
    phone: values.phone.trim(),
    [kind === 'course' ? 'course_slug' : 'bootcamp_slug']: slug,
  };
  if (!variant.consent) return { ...identity, ...answersOf(values, variant) };
  return {
    ...identity,
    country: values.country,
    experience_level: values.experience_level,
    contact_method: values.contact_method,
    privacy_consent: true,
    marketing_consent: values.marketing_consent,
  };
}

export function hasRegistrationFields(fieldIds: readonly string[], variant: RegistrationVariant = STANDARD_REGISTRATION): boolean {
  return variant.formFields.every((id) => fieldIds.includes(id));
}

export function registrationDetails(values: RegistrationValues, variant: RegistrationVariant = STANDARD_REGISTRATION): BootcampRegistrationDetails {
  if (!variant.consent) return { qualification: values.qualification, startDate: values.start_date };
  return {
    country: values.country,
    experienceLevel: values.experience_level,
    contactMethod: values.contact_method,
    marketingConsent: values.marketing_consent,
    privacyConsent: true,
  };
}

export type RegistrationRoute = 'free' | 'paid' | 'existing' | 'blocked';

export function registrationRoute(kind: RegistrationCta['kind']): RegistrationRoute {
  if (kind === 'free' || kind === 'paid') return kind;
  return kind === 'unavailable' ? 'blocked' : 'existing';
}

export function splitName(fullName: string): { firstName: string; lastName?: string } {
  const [firstName = '', ...rest] = fullName.trim().split(/\s+/);
  return rest.length > 0 ? { firstName, lastName: rest.join(' ') } : { firstName };
}

export async function resolveRegistrationFormId(
  known: number | null,
  refetch: () => Promise<number | null>,
): Promise<number | null> {
  return known ?? refetch();
}

export const FORM_TOKEN_INVALID = 'FORM_TOKEN_INVALID';
const DUPLICATE_LEAD_CODES = new Set(['FORM_DUPLICATE', 'FORM_ALREADY_SUBMITTED']);
const TOKEN_MAX_AGE_MS = 50 * 60 * 1000;

export function isDuplicateLead(code: string): boolean {
  return DUPLICATE_LEAD_CODES.has(code);
}

export function tokenIsStale(fetchedAt: number, now: number): boolean {
  return now - fetchedAt >= TOKEN_MAX_AGE_MS;
}

export function cartHasRoom(itemCount: number, alreadyInCart: boolean, maxItems: number): boolean {
  return alreadyInCart || itemCount < maxItems;
}

export type LeadOutcome = 'received' | 'duplicate';
export type LeadAcknowledgement = 'received' | 'already_received';

export function leadAcknowledgement(
  outcome: LeadOutcome,
  evidence: { markerMatches: boolean; afterNetworkError: boolean },
): LeadAcknowledgement {
  if (outcome === 'received' || evidence.markerMatches || evidence.afterNetworkError) return 'received';
  return 'already_received';
}

export type RegistrationFailure =
  | 'already_registered'
  | 'unavailable'
  | 'phone_required'
  | 'invalid_phone'
  | 'invalid_details'
  | 'rate_limited'
  | 'session_ended'
  | 'spam_blocked'
  | 'token_expired'
  | 'verification_required'
  | 'form_unavailable'
  | 'cart_full'
  | 'network'
  | 'generic';

export interface FailureSignal {
  status: number;
  code: string;
  fieldNames: readonly string[];
}

const UNAVAILABLE_CODES = new Set(['bootcamp_unavailable', 'registration_unavailable']);
const TOKEN_CODES = new Set(['FORM_TOKEN_EXPIRED', FORM_TOKEN_INVALID]);

export function registrationFailure(signal: FailureSignal | null): RegistrationFailure {
  if (!signal) return 'network';
  if (signal.code === 'already_registered') return 'already_registered';
  if (UNAVAILABLE_CODES.has(signal.code)) return 'unavailable';
  if (signal.code === 'phone_required') return 'phone_required';
  if (signal.code === 'registration_details_required') return 'invalid_details';
  if (signal.code === 'FORM_SPAM_BLOCKED') return 'spam_blocked';
  if (TOKEN_CODES.has(signal.code)) return 'token_expired';
  if (signal.status === 429) return 'rate_limited';
  if (signal.status === 401) return 'session_ended';
  if (signal.status === 422) {
    if (signal.fieldNames.includes('phone')) return 'invalid_phone';
    if (signal.fieldNames.length > 0) return 'invalid_details';
  }
  return 'generic';
}

export interface SubmitGuard {
  enter(): boolean;
  leave(): void;
}

export function createSubmitGuard(): SubmitGuard {
  let busy = false;
  return {
    enter() {
      if (busy) return false;
      busy = true;
      return true;
    },
    leave() {
      busy = false;
    },
  };
}
