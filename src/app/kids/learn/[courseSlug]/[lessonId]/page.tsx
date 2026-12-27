import type { Metadata } from 'next';
import { KidsLessonPage } from '@/components/kids/learn/KidsLessonPage';
import { decodeRouteParam } from '@/lib/utils/route-param';

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function KidsLessonRoute({ params }: { params: Promise<{ courseSlug: string; lessonId: string }> }) {
  const { courseSlug, lessonId } = await params;
  return <KidsLessonPage courseSlug={decodeRouteParam(courseSlug)} lessonId={decodeRouteParam(lessonId)} />;
}
