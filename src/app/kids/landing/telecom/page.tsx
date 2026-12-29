import type { Metadata } from 'next';
import {
  DEFAULT_TELECOM_COURSE_OFFER,
  DEFAULT_TELECOM_COURSE_SLUG,
  type TelecomCourseOffer,
} from '@/components/kids/landing/telecom/TelecomCourseOffer';
import { TelecomHomeLandingPage } from '@/components/kids/landing/telecom/TelecomHomeLandingPage';
import { getCourse } from '@/lib/api';
import { serverHttp } from '@/lib/api/http.server';
import { telecomLandingMessages as m } from '@/lib/kids/messages/telecom-landing';
import { kidsPageMetadata } from '@/lib/kids/seo';

export const metadata: Metadata = {
  ...kidsPageMetadata('/landing/telecom', m.home.metaTitle),
  description: m.home.metaDescription,
};

async function loadTelecomCourseOffer(): Promise<TelecomCourseOffer> {
  const slug = process.env.NEXT_PUBLIC_KIDS_TELECOM_COURSE_SLUG?.trim() || DEFAULT_TELECOM_COURSE_SLUG;
  const course = await getCourse(serverHttp, slug).catch(() => null);
  if (!course) return DEFAULT_TELECOM_COURSE_OFFER;

  return {
    id: String(course.id),
    slug: course.slug,
    title: course.title,
    price: course.price,
    thumbnailUrl: course.thumbnailUrl,
    isEnrollmentOpen: course.isEnrollmentOpen !== false,
  };
}

export default async function KidsTelecomLandingHomeRoute() {
  const course = await loadTelecomCourseOffer();
  return <TelecomHomeLandingPage course={course} />;
}
