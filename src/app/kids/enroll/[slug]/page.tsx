import { KidsEnrollPage } from '@/components/kids/KidsEnrollPage';
import { loadKidsCourse } from '@/components/kids/KidsCourseRoute';
import { decodeRouteParam } from '@/lib/utils/route-param';

export default async function KidsEnrollRoute({ params }: { params: Promise<{ slug: string }> }) {
  const course = await loadKidsCourse(decodeRouteParam((await params).slug));
  return <KidsEnrollPage course={course} />;
}
