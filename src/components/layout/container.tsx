import * as React from 'react';
import { cn } from '@/lib/utils/cn';

export interface ContainerProps extends React.HTMLAttributes<HTMLDivElement> {
  as?: React.ElementType;
}

export function Container({ as, className, ...props }: ContainerProps) {
  const Comp = as ?? 'div';
  return (
    <Comp
      className={cn('mx-auto w-full max-w-[var(--layout-container-max)] px-4 sm:px-6', className)}
      {...props}
    />
  );
}
