import type { Metadata } from 'next';
import { KidsCourseRoute, kidsCourseMetadata } from '@/components/kids/KidsCourseRoute';

type Params = Promise<{ slug: string }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  return kidsCourseMetadata(params);
}

export default function KidsCoursePage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  return <KidsCourseRoute params={params} searchParams={searchParams} />;
}
