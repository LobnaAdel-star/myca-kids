import { ChevronLeft, Home } from 'lucide-react';
import Link from 'next/link';
import { Fragment } from 'react';
import { cn } from '@/lib/utils/cn';

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export function Breadcrumb({
  items,
  className,
}: {
  items: BreadcrumbItem[];
  className?: string;
}) {
  return (
    <nav
      aria-label="مسار التنقّل"
      className={cn('flex flex-wrap items-center gap-2 text-sm', className)}
    >
      <Link
        href="/"
        aria-label="الرئيسية"
        className="text-muted-foreground transition-colors hover:text-primary"
      >
        <Home className="size-5" aria-hidden />
      </Link>
      {items.map((item, index) => {
        const isCurrent = index === items.length - 1 || !item.href;
        return (
          <Fragment key={item.href ?? item.label}>
            <ChevronLeft className="size-3.5 text-muted-foreground" aria-hidden />
            {isCurrent ? (
              <span
                aria-current="page"
                className="min-w-0 max-w-full truncate font-bold text-section-title"
              >
                {item.label}
              </span>
            ) : (
              <Link
                href={item.href as string}
                className="text-brand-300 transition-colors hover:text-primary"
              >
                {item.label}
              </Link>
            )}
          </Fragment>
        );
      })}
    </nav>
  );
}
