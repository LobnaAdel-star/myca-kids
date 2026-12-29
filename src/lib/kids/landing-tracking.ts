import { claimOnce, pushEvent } from '@/lib/analytics/dataLayer';
import { sendMetaEvent } from '@/lib/metaPixel/pixel';

export interface LandingRegistrationEvent {
  id: string;
  courseSlug: string;
  courseName: string;
  value?: number;
  currency?: string;
}

export function createRegistrationEventId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function trackLandingRegistrationSuccess(event: LandingRegistrationEvent): boolean {
  const id = event.id.trim();
  const courseSlug = event.courseSlug.trim();
  const courseName = event.courseName.trim();

  if (!id || !courseSlug || !courseName) return false;
  if (!claimOnce(`reg:${id}`)) return false;

  const data = {
    content_ids: [courseSlug],
    content_name: courseName,
    value: event.value ?? 0,
    currency: event.currency ?? 'USD',
  };

  pushEvent('registration_success', { event_id: id, ...data });
  sendMetaEvent('CompleteRegistration', data, id);
  return true;
}
