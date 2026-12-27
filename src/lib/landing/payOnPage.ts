import type { RegistrationValues } from './registration';
import { sessionStore } from './signupPrefill';

/**
 * Pay on the landing page: every Arabic landing shows the site's checkout in place of the
 * registration form once the lead is saved. A page listed here goes back to sending the
 * visitor to /checkout instead (empty: none does).
 */
export const CHECKOUT_ELSEWHERE: { readonly bootcamps: readonly string[]; readonly courses: readonly string[] } = {
  bootcamps: [],
  courses: [],
};

export const paysOnPage = (kind: 'course' | 'bootcamp', slug: string): boolean =>
  !(kind === 'course' ? CHECKOUT_ELSEWHERE.courses : CHECKOUT_ELSEWHERE.bootcamps).includes(slug);

/**
 * What the order page tells a buyer who paid on a landing page:
 * - bootcamp: customer service will call (no account talk at all);
 * - course-new: the account was made at the pay step, so the "choose your password" email is on its way;
 * - course: an existing account bought the course (the usual page).
 */
export type LandingPayOutcome = 'bootcamp' | 'course' | 'course-new';

const KEY = 'myca:landing-pay';
const PATH_KEY = 'myca:landing-pay-path';

export function rememberLandingPay(outcome: LandingPayOutcome): void {
  try {
    sessionStore()?.setItem(KEY, outcome);
    if (typeof window !== 'undefined') sessionStore()?.setItem(PATH_KEY, window.location.pathname);
  } catch {
    // Storage full or blocked: the order page falls back to its usual copy.
  }
}

/** The landing page the buyer paid from, for "try again" when a payment does not go through. */
export function readLandingPayPath(): string | null {
  try {
    const value = sessionStore()?.getItem(PATH_KEY) ?? null;
    return value && value.startsWith('/') && !value.startsWith('//') ? value : null;
  } catch {
    return null;
  }
}

export function readLandingPay(): LandingPayOutcome | null {
  try {
    const value = sessionStore()?.getItem(KEY);
    return value === 'bootcamp' || value === 'course' || value === 'course-new' ? value : null;
  } catch {
    return null;
  }
}

/** The form's choice fields, kept for "try again" so the visitor does not pick them twice. */
const CHOICE_FIELDS = ['qualification', 'study_major', 'prior_experience', 'goal', 'start_date'] as const;
const choicesKey = (leadKey: string) => `myca:landing-choices:${leadKey}`;

export function rememberLandingChoices(leadKey: string, values: RegistrationValues): void {
  const picked: Record<string, string> = {};
  for (const field of CHOICE_FIELDS) if (values[field]) picked[field] = values[field];
  try {
    sessionStore()?.setItem(choicesKey(leadKey), JSON.stringify(picked));
  } catch {
    // Nothing kept: the visitor picks again.
  }
}

/** The saved choices as stored (a string, so a snapshot stays stable), or null. */
export function readLandingChoicesRaw(leadKey: string): string | null {
  try {
    return sessionStore()?.getItem(choicesKey(leadKey)) ?? null;
  } catch {
    return null;
  }
}

/**
 * Fills every empty choice field from the saved choices; anything the visitor picks wins.
 * With `startDates`, a saved start date that is no longer offered stays empty.
 */
export function withSavedChoices(values: RegistrationValues, raw: string | null, startDates?: readonly string[]): RegistrationValues {
  if (!raw) return values;
  let saved: Record<string, unknown>;
  try {
    saved = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return values;
  }
  const next = { ...values };
  for (const field of CHOICE_FIELDS) {
    const value = saved[field];
    if (field === 'start_date' && startDates && !startDates.includes(String(value))) continue;
    if (!next[field] && typeof value === 'string') next[field] = value;
  }
  return next;
}

export function clearLandingPay(): void {
  try {
    sessionStore()?.removeItem(KEY);
    sessionStore()?.removeItem(PATH_KEY);
  } catch {
    // Nothing to clear.
  }
}
