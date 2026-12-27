'use client';

import { ChevronLeft, ChevronRight, Lock } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/utils/cn';
import { usePlayerContext } from './context';
import { adjacentItems, itemHref } from './utils';

export function LessonNav({ itemId }: { itemId: string }) {
  const { courseSlug, sections, paths, labels } = usePlayerContext();
  const { prev, next } = adjacentItems(sections, itemId);

  return (
    <nav
      aria-label={labels.outline.navAria}
      className="flex flex-wrap items-center justify-between gap-3"
    >
      {prev ? (
        <Link
          href={itemHref(courseSlug, prev.id, paths.basePath)}
          className={cn(
            'group inline-flex h-10 max-w-[48%] items-center gap-1.5 rounded-full border border-brand-500 px-5 text-sm font-medium text-brand-500 transition-colors',
            'hover:bg-brand-500/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
          )}
        >
          <ChevronRight className="size-5 shrink-0" aria-hidden />
          {!prev.available && <Lock className="size-3.5 shrink-0" aria-hidden />}
          <span className="truncate">{prev.title}</span>
        </Link>
      ) : (
        <span aria-hidden />
      )}

      {next ? (
        <Link
          href={itemHref(courseSlug, next.id, paths.basePath)}
          className={cn(
            'group inline-flex h-10 max-w-[48%] items-center gap-1.5 rounded-full bg-brand-500 px-5 text-sm font-medium text-white transition-colors',
            'hover:bg-brand-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
          )}
        >
          {!next.available && <Lock className="size-3.5 shrink-0" aria-hidden />}
          <span className="truncate">{next.title}</span>
          <ChevronLeft className="size-5 shrink-0" aria-hidden />
        </Link>
      ) : (
        <span aria-hidden />
      )}
    </nav>
  );
}
