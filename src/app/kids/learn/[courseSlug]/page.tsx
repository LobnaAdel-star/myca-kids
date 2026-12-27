import { redirectToKidsLearnIndex } from '@/components/kids/learn/KidsLearnIndex';
import { decodeRouteParam } from '@/lib/utils/route-param';

export default async function KidsLearnCourseIndex({ params }: { params: Promise<{ courseSlug: string }> }) {
  const { courseSlug } = await params;
  await redirectToKidsLearnIndex(decodeRouteParam(courseSlug));
  return null;
}
