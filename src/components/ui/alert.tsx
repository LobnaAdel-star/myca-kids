import { AlertCircle, CheckCircle2, Info, TriangleAlert } from 'lucide-react';
import { cva, type VariantProps } from 'class-variance-authority';
import * as React from 'react';
import { cn } from '@/lib/utils/cn';

const alertVariants = cva('relative flex gap-3 rounded-lg border p-4 text-sm', {
  variants: {
    variant: {
      info: 'border-info/30 bg-info-subtle text-foreground',
      success: 'border-success/30 bg-success-subtle text-foreground',
      warning: 'border-warning/40 bg-warning-subtle text-foreground',
      danger: 'border-danger/30 bg-danger-subtle text-foreground',
    },
  },
  defaultVariants: {
    variant: 'info',
  },
});

const iconFor = {
  info: Info,
  success: CheckCircle2,
  warning: TriangleAlert,
  danger: AlertCircle,
} as const;

const iconColor = {
  info: 'text-info',
  success: 'text-success',
  warning: 'text-warning',
  danger: 'text-danger',
} as const;

export interface AlertProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof alertVariants> {
  title?: string;
  hideIcon?: boolean;
}

export function Alert({
  className,
  variant = 'info',
  title,
  hideIcon,
  children,
  ...props
}: AlertProps) {
  const v = variant ?? 'info';
  const Icon = iconFor[v];
  return (
    <div role="alert" className={cn(alertVariants({ variant }), className)} {...props}>
      {!hideIcon && <Icon className={cn('mt-0.5 size-5 shrink-0', iconColor[v])} />}
      <div className="flex min-w-0 flex-col gap-1">
        {title && <p className="font-semibold leading-tight">{title}</p>}
        {children && <div className="text-muted-foreground">{children}</div>}
      </div>
    </div>
  );
}
