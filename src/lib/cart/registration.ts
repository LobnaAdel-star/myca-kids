import type { BootcampRegistrationDetails, CartItem, OpenEnrolmentDetails } from './types';

const MAX_VALUE = 64;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function text(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 && value.length <= MAX_VALUE ? value : null;
}

export function isOpenEnrolment(details: BootcampRegistrationDetails): details is OpenEnrolmentDetails {
  return 'startDate' in details;
}

function readOpenEnrolment(raw: Record<string, unknown>): OpenEnrolmentDetails | undefined {
  const qualification = text(raw.qualification);
  const startDate = text(raw.startDate);
  return qualification && startDate && ISO_DATE.test(startDate) ? { qualification, startDate } : undefined;
}

export function readRegistrationDetails(value: unknown): BootcampRegistrationDetails | undefined {
  if (!value || typeof value !== 'object') return undefined;
  const raw = value as Record<string, unknown>;
  if ('startDate' in raw) return readOpenEnrolment(raw);
  const country = text(raw.country);
  const experienceLevel = text(raw.experienceLevel);
  const contactMethod = text(raw.contactMethod);
  if (!country || !experienceLevel || !contactMethod || raw.privacyConsent !== true) return undefined;
  return { country, experienceLevel, contactMethod, marketingConsent: raw.marketingConsent === true, privacyConsent: true };
}

export function registrationBody(details: BootcampRegistrationDetails) {
  if (isOpenEnrolment(details)) return { qualification: details.qualification, start_date: details.startDate };
  return {
    country: details.country,
    experience_level: details.experienceLevel,
    contact_method: details.contactMethod,
    marketing_consent: details.marketingConsent,
    privacy_consent: details.privacyConsent,
  };
}

export function checkoutRegistration(items: readonly CartItem[]): BootcampRegistrationDetails | undefined {
  return items.find((item) => item.registration !== undefined
    && (item.type === 'bootcamp' || isOpenEnrolment(item.registration)))?.registration;
}

export function hasOpenEnrolment(items: readonly CartItem[]): boolean {
  return items.some((item) => item.type === 'bootcamp' && item.registration !== undefined && isOpenEnrolment(item.registration));
}
