import type { ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';

export interface DashboardSectionProps {
  id?: string;
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function DashboardSection({
  id,
  title,
  description,
  action,
  children,
  className,
}: DashboardSectionProps) {
  return (
    <section id={id} aria-labelledby={id ? `${id}-heading` : undefined} className={cn('scroll-mt-24', className)}>
      <div className="mb-4 flex flex-col items-start gap-2 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between sm:gap-3">
        <div className="min-w-0 flex flex-col gap-1">
          <h2
            id={id ? `${id}-heading` : undefined}
            className="text-lg font-semibold tracking-tight text-foreground"
          >
            {title}
          </h2>
          {description && <p className="text-sm text-muted-foreground">{description}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
