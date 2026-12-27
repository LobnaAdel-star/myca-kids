import 'server-only';
import { getCategories, getCourse, getCourses, isApiError } from '@/lib/api';
import { serverHttp } from '@/lib/api/http.server';
import { KIDS_CATEGORY_ID } from '@/lib/catalogue/kids-category';
import { learnRedirectTarget, subtreeIds } from './routing';

export async function kidsCategoryIds(): Promise<Set<string>> {
  if (!KIDS_CATEGORY_ID) return new Set();
  return subtreeIds(await getCategories(serverHttp), KIDS_CATEGORY_ID);
}

export async function getKidsCourses(limit: number) {
  if (!KIDS_CATEGORY_ID) return null;
  return getCourses(serverHttp, { category: KIDS_CATEGORY_ID, limit });
}

export async function kidsLearnRedirect(courseSlug: string, lessonId: string | null): Promise<string | null> {
  const course = await getCourse(serverHttp, courseSlug).catch((err: unknown) => {
    if (isApiError(err) && err.status === 404) return null;
    throw err;
  });
  if (!course) return null;
  return learnRedirectTarget(course, await kidsCategoryIds(), lessonId);
}
