import { KidsConfirmedPage } from '@/components/kids/KidsConfirmedPage';
import { loadKidsCourse } from '@/components/kids/KidsCourseRoute';
import { decodeRouteParam } from '@/lib/utils/route-param';

export default async function KidsConfirmedRoute({ params }: { params: Promise<{ slug: string }> }) {
  await loadKidsCourse(decodeRouteParam((await params).slug));
  return <KidsConfirmedPage />;
}
