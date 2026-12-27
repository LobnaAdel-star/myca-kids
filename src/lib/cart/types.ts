import type { ID } from '@/lib/api/types';

export const MAX_CART_ITEMS = 20;

export interface StandardRegistrationDetails {
  country: string;
  experienceLevel: string;
  contactMethod: string;
  marketingConsent: boolean;
  privacyConsent: true;
}

export interface OpenEnrolmentDetails {
  qualification: string;
  startDate: string;
}

export type BootcampRegistrationDetails = StandardRegistrationDetails | OpenEnrolmentDetails;

export interface CartItem {
  type: 'course' | 'bundle' | 'bootcamp';
  id: ID;
  slug: string;
  title: string;
  thumbnailUrl: string | null;
  registration?: BootcampRegistrationDetails;
  registrationLink?: string;
}

export type AddItemResult =
  | { ok: true }
  | { ok: false; reason: 'already_in_cart' | 'cart_full' };

export interface CartState {
  items: CartItem[];
  couponCode: string | null;
  idempotencyKey: string;
}
