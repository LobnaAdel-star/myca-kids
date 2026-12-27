import { notFound } from 'next/navigation';
import { KidsCoursesPage } from '@/components/kids/KidsCoursesPage';
import { kidsMessages } from '@/lib/kids/messages';
import { kidsPageMetadata } from '@/lib/kids/seo';
import { getKidsCourses } from '@/lib/kids/server';

export const metadata = kidsPageMetadata('/courses', kidsMessages.coursesTitle);

export default async function KidsCoursesRoute() {
  const page = await getKidsCourses(24);
  if (!page) notFound();
  return <KidsCoursesPage courses={page.data} />;
}
