'use client';

import { BookOpen } from 'lucide-react';
import Link from 'next/link';
import { type ReactNode } from 'react';
import { Breadcrumb, type BreadcrumbItem } from '@/components/layout/breadcrumb';
import type { CoursePlayer } from '@/lib/api';
import { bookletReadHref } from '@/lib/api/booklets';
import { useCourse } from '@/lib/api/queries';
import { CertificatePopup } from './certificate-popup';
import { PlayerProvider, usePlayerContext } from './context';
import { LessonSidebar } from './lesson-sidebar';
import type { LearnLabels } from './labels';
import { findItem, type LearnPaths } from './utils';

export interface LearnShellProps {
  courseSlug: string;
  initialPlayer: CoursePlayer;
  paths?: LearnPaths;
  labels?: LearnLabels;
  children: ReactNode;
}

export function LearnShell({ courseSlug, initialPlayer, paths, labels, children }: LearnShellProps) {
  return (
    <PlayerProvider courseSlug={courseSlug} initialPlayer={initialPlayer} paths={paths} labels={labels}>
      <LearnLayout>{children}</LearnLayout>
    </PlayerProvider>
  );
}

function LearnLayout({ children }: { children: ReactNode }) {
  const {
    certificateOpen,
    setCertificateOpen,
    courseTitle,
    courseSlug,
    sections,
    currentItemId,
    paths,
  } = usePlayerContext();

  const currentItem = currentItemId ? findItem(sections, currentItemId) : undefined;
  const crumbs: BreadcrumbItem[] = [
    { label: paths.catalogueLabel, href: paths.catalogueHref },
    { label: courseTitle, href: `${paths.courseBasePath}/${encodeURIComponent(courseSlug)}` },
    ...(currentItem ? [{ label: currentItem.title }] : []),
  ];

  return (
    <div className="min-h-screen bg-surface-2">
      <div className="mx-auto flex w-full max-w-7xl flex-col px-4 py-4 sm:px-6 sm:py-6">
        <Breadcrumb items={crumbs} className="mb-4 sm:mb-6" />

        <div className="flex flex-col gap-4 lg:flex-row-reverse lg:items-start lg:gap-6">
          <div className="min-w-0 flex-1">
            {children}
            <CourseBooklets courseSlug={courseSlug} />
          </div>

          <aside className="w-full shrink-0 lg:w-[338px]">
            <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm lg:sticky lg:top-20 lg:h-[calc(100vh-6rem)]">
              <LessonSidebar />
            </div>
          </aside>
        </div>
      </div>

      <CertificatePopup
        courseTitle={courseTitle}
        open={certificateOpen}
        onOpenChange={setCertificateOpen}
      />
    </div>
  );
}

function CourseBooklets({ courseSlug }: { courseSlug: string }) {
  const { labels } = usePlayerContext();
  const { data: course } = useCourse(courseSlug);
  const booklets = course?.linkedBooklets ?? [];
  if (booklets.length === 0) return null;

  return (
    <nav
      aria-labelledby="learn-course-booklets"
      className="mt-4 rounded-2xl border border-border bg-card p-4 shadow-sm sm:mt-6"
    >
      <h2 id="learn-course-booklets" className="text-base font-bold text-brand-700">
        {labels.booklets.title}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        {labels.booklets.description}
      </p>
      <ul role="list" className="mt-3 grid gap-2 sm:grid-cols-2">
        {booklets.map((booklet) => (
          <li key={booklet.id}>
            <Link
              href={bookletReadHref(booklet)}
              className="flex items-center gap-3 rounded-xl border border-border px-3 py-2.5 text-sm text-foreground transition-colors hover:border-border-hover hover:bg-surface-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <BookOpen className="size-4 shrink-0 text-brand-600" aria-hidden />
              <span className="line-clamp-2 min-w-0 flex-1 text-start">{booklet.title}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
