import { Loader2 } from 'lucide-react';
import * as React from 'react';
import { cn } from '@/lib/utils/cn';

export interface SpinnerProps extends React.SVGAttributes<SVGSVGElement> {
  size?: 'sm' | 'md' | 'lg';
  label?: string;
}

const sizeClass: Record<NonNullable<SpinnerProps['size']>, string> = {
  sm: 'size-4',
  md: 'size-6',
  lg: 'size-8',
};

export function Spinner({ size = 'md', label = 'جارٍ التحميل', className, ...props }: SpinnerProps) {
  return (
    <span role="status" aria-live="polite" className="inline-flex items-center">
      <Loader2
        className={cn('animate-spin text-muted-foreground', sizeClass[size], className)}
        {...props}
      />
      <span className="sr-only">{label}</span>
    </span>
  );
}
