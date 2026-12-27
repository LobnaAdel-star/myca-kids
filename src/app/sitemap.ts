import type { MetadataRoute } from 'next';
import { kidsCourseHref, kidsPath } from '@/lib/kids/routing';
import { getKidsCourses } from '@/lib/kids/server';
import { SITE_URL } from '@/lib/seo/canonical';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const lastModified = new Date();
  const courses = (await getKidsCourses(100))?.data ?? [];

  return [
    ...['', '/courses', '/contact'].map((path) => ({
      url: `${SITE_URL}${kidsPath(path)}`,
      lastModified,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
    ...courses.map((course) => ({
      url: `${SITE_URL}${kidsCourseHref(course.slug)}`,
      lastModified,
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    })),
  ];
}
