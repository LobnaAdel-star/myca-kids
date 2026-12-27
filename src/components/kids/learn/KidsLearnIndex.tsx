import { redirect } from 'next/navigation';
import { firstItemId } from '@/components/learn/player';
import { loadKidsCourse } from '@/components/kids/KidsCourseRoute';
import { serverHttp } from '@/lib/api/http.server';
import { getCoursePlayer, isApiError } from '@/lib/api';
import { kidsCourseHref, kidsLearnHref } from '@/lib/kids/routing';

export async function redirectToKidsLearnIndex(courseSlug: string): Promise<never> {
  const course = await loadKidsCourse(courseSlug);
  const player = await getCoursePlayer(serverHttp, courseSlug).catch((err: unknown) => {
    if (isApiError(err) && (err.status === 403 || err.status === 404)) return null;
    throw err;
  });
  const itemId = player ? (player.enrollment.lastItemId ?? firstItemId(player.sections)) : null;
  return redirect(itemId ? kidsLearnHref(courseSlug, itemId) : kidsCourseHref(course.slug));
}
