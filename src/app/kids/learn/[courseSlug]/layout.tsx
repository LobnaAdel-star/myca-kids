import type { ReactNode } from 'react';
import { KidsLearnLayout } from '@/components/kids/learn/KidsLearnLayout';
import { decodeRouteParam } from '@/lib/utils/route-param';

export default async function KidsLearnCourseLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ courseSlug: string }>;
}) {
  const { courseSlug } = await params;
  return (
    <KidsLearnLayout courseSlug={decodeRouteParam(courseSlug)}>
      {children}
    </KidsLearnLayout>
  );
}
