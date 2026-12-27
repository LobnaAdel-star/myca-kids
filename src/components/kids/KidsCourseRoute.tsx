import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { KidsCourseDetailPage } from '@/components/kids/KidsCourseDetailPage';
import { getCourse, isApiError, type Course } from '@/lib/api';
import { serverHttp } from '@/lib/api/http.server';
import { isInCategorySet } from '@/lib/kids/routing';
import { kidsCategoryIds } from '@/lib/kids/server';
import { kidsPageMetadata } from '@/lib/kids/seo';
import { decodeRouteParam } from '@/lib/utils/route-param';

type Params = Promise<{ slug: string }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export async function loadKidsCourse(rawSlug: string): Promise<Course> {
  let course: Course;
  try {
    course = await getCourse(serverHttp, decodeRouteParam(rawSlug));
  } catch (err) {
    if (isApiError(err) && err.status === 404) notFound();
    throw err;
  }
  if (!isInCategorySet(course, await kidsCategoryIds())) notFound();
  return course;
}

export async function kidsCourseMetadata(params: Params): Promise<Metadata> {
  const course = await loadKidsCourse((await params).slug);
  return kidsPageMetadata(`/courses/${encodeURIComponent(course.slug)}`, course.title);
}

export async function KidsCourseRoute({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const course = await loadKidsCourse(slug);
  return <KidsCourseDetailPage course={course} tab={sp.tab} />;
}
