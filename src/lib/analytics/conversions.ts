import { analyticsEnabled, claimOnce, pushEvent } from './dataLayer';
import { leadPayload, signUpPayload, type SignUpMethod } from './conversionPayloads';

export function trackLead(formId: number, submissionId: string | null): boolean {
  if (!analyticsEnabled() || !submissionId) return false;
  if (!claimOnce(`lead:${submissionId}`)) return false;

  pushEvent('generate_lead', leadPayload(formId, submissionId));
  return true;
}

export function trackSignUp(method: SignUpMethod): void {
  pushEvent('sign_up', signUpPayload(method));
}
