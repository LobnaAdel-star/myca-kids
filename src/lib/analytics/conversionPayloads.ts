export type SignUpMethod = 'email' | 'google';

export const LEAD_CURRENCY = 'USD';

const FORM_NAMES: Readonly<Record<number, string>> = {
  1: 'newsletter',
  2: 'contact',
  3: 'certificate_partnership',
  4: 'consultation',
  5: 'download',
  6: 'bundle_inquiry',
  7: 'booklet_inquiry',
  8: 'bootcamp_inquiry',
  9: 'contact',
};

export function formNameFor(formId: number): string {
  return FORM_NAMES[formId] ?? `form_${formId}`;
}

export function leadPayload(formId: number, submissionId: string) {
  return {
    form_name: formNameFor(formId),
    lead_id: `LEAD-${submissionId}`,
    value: 0,
    currency: LEAD_CURRENCY,
  };
}

export function signUpPayload(method: SignUpMethod) {
  return { method };
}
