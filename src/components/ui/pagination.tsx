'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import * as React from 'react';
import { cn } from '@/lib/utils/cn';

export interface PaginationProps {
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
  className?: string;
  siblingCount?: number;
}

function range(start: number, end: number): number[] {
  return Array.from({ length: end - start + 1 }, (_, i) => start + i);
}

function buildPages(page: number, pageCount: number, siblingCount: number): number[] {
  const totalNumbers = siblingCount * 2 + 5;
  if (pageCount <= totalNumbers) return range(1, pageCount);

  const left = Math.max(page - siblingCount, 2);
  const right = Math.min(page + siblingCount, pageCount - 1);
  const showLeftDots = left > 2;
  const showRightDots = right < pageCount - 1;

  const pages: number[] = [1];
  if (showLeftDots) pages.push(-1);
  pages.push(...range(left, right));
  if (showRightDots) pages.push(-1);
  pages.push(pageCount);
  return pages;
}

export function Pagination({
  page,
  pageCount,
  onPageChange,
  className,
  siblingCount = 1,
}: PaginationProps) {
  if (pageCount <= 1) return null;
  const pages = buildPages(page, pageCount, siblingCount);

  const btn =
    'inline-flex h-9 min-w-9 items-center justify-center rounded-md border border-border px-2 text-sm transition-colors disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring';

  return (
    <nav
      className={cn('flex flex-wrap items-center justify-center gap-1', className)}
      aria-label="ترقيم الصفحات"
      role="navigation"
    >
      <button
        type="button"
        className={cn(btn, 'hover:bg-surface-2')}
        onClick={() => onPageChange(page - 1)}
        disabled={page <= 1}
        aria-label="الصفحة السابقة"
      >
        <ChevronRight className="size-4" />
      </button>

      {pages.map((p, i) =>
        p === -1 ? (
          <span
            key={`dots-${i}`}
            className="inline-flex h-9 min-w-9 items-center justify-center text-sm text-muted-foreground"
            aria-hidden
          >
            …
          </span>
        ) : (
          <button
            key={p}
            type="button"
            className={cn(
              btn,
              p === page
                ? 'border-primary bg-primary text-primary-foreground'
                : 'hover:bg-surface-2',
            )}
            onClick={() => onPageChange(p)}
            aria-current={p === page ? 'page' : undefined}
            aria-label={`الصفحة ${p}`}
          >
            {p}
          </button>
        ),
      )}

      <button
        type="button"
        className={cn(btn, 'hover:bg-surface-2')}
        onClick={() => onPageChange(page + 1)}
        disabled={page >= pageCount}
        aria-label="الصفحة التالية"
      >
        <ChevronLeft className="size-4" />
      </button>
    </nav>
  );
}
