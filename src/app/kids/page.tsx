import { notFound } from 'next/navigation';
import { KidsHomePage } from '@/components/kids/KidsHomePage';
import { kidsMessages } from '@/lib/kids/messages';
import { kidsPageMetadata } from '@/lib/kids/seo';
import { getKidsCourses } from '@/lib/kids/server';

export const metadata = kidsPageMetadata('', kidsMessages.hero.eyebrow);

export default async function KidsHomeRoute() {
  const page = await getKidsCourses(3);
  if (!page) notFound();
  return <KidsHomePage courses={page.data} />;
}
