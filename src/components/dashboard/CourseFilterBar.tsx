import { BookCopy, BookOpen, BookX, GraduationCap, type LucideIcon } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/utils/cn';

export type CourseFilterKey = 'all' | 'completed' | 'in-progress' | 'not-started';

const FILTER_ICON: Record<CourseFilterKey, LucideIcon> = {
  all: BookCopy,
  completed: GraduationCap,
  'in-progress': BookOpen,
  'not-started': BookX,
};

export interface CourseFilterBarProps {
  items: { key: CourseFilterKey; label: string; count: number }[];
  active: CourseFilterKey;
  hrefFor: (key: CourseFilterKey) => string;
  label: string;
  className?: string;
}

export function CourseFilterBar({
  items,
  active,
  hrefFor,
  label,
  className,
}: CourseFilterBarProps) {
  return (
    <nav
      aria-label={label}
      className={cn('-mx-1 flex justify-start overflow-x-auto px-1 py-1', className)}
    >
      <ul className="inline-flex w-max items-center gap-0 rounded-full bg-surface-2 p-1">
        {items.map((item, index) => {
          const Icon = FILTER_ICON[item.key];
          const isActive = item.key === active;
          const prev = items[index - 1];
          const showDivider = index > 0 && !isActive && prev?.key !== active;

          return (
            <li key={item.key} className="flex items-center">
              {showDivider && (
                <span aria-hidden className="mx-0.5 h-6 w-px shrink-0 bg-border" />
              )}
              <Link
                href={hrefFor(item.key)}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'inline-flex items-center gap-1.5 whitespace-nowrap rounded-3xl px-4 py-2',
                  'text-base font-semibold transition-colors',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
                  isActive
                    ? 'bg-primary text-primary-foreground'
                    : 'text-primary hover:bg-background/60',
                )}
              >
                <Icon className="size-[18px] shrink-0" aria-hidden />
                {item.label}
                <span className="tabular-nums">({item.count})</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
