import type { Money } from '@/lib/api';

export interface TelecomCourseOffer {
  id: string | null;
  slug: string;
  title: string;
  price: Money;
  thumbnailUrl: string | null;
  isEnrollmentOpen: boolean;
}

export const DEFAULT_TELECOM_COURSE_SLUG = 'telecom-for-kids';

export const DEFAULT_TELECOM_COURSE_OFFER: TelecomCourseOffer = {
  id: null,
  slug: DEFAULT_TELECOM_COURSE_SLUG,
  title: 'هندسة الاتصالات المتكاملة للأطفال',
  price: { amount: 9900, currency: 'USD' },
  thumbnailUrl: null,
  isEnrollmentOpen: true,
};
