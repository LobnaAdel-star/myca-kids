'use client';

import * as AvatarPrimitive from '@radix-ui/react-avatar';
import * as React from 'react';
import { cn } from '@/lib/utils/cn';

export const Avatar = React.forwardRef<
  React.ElementRef<typeof AvatarPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof AvatarPrimitive.Root>
>(({ className, ...props }, ref) => (
  <AvatarPrimitive.Root
    ref={ref}
    className={cn(
      'relative flex size-10 shrink-0 overflow-hidden rounded-full bg-surface-2',
      className,
    )}
    {...props}
  />
));
Avatar.displayName = 'Avatar';

export const AvatarImage = React.forwardRef<
  React.ElementRef<typeof AvatarPrimitive.Image>,
  React.ComponentPropsWithoutRef<typeof AvatarPrimitive.Image>
>(({ className, ...props }, ref) => (
  <AvatarPrimitive.Image
    ref={ref}
    className={cn('aspect-square size-full object-cover', className)}
    {...props}
  />
));
AvatarImage.displayName = 'AvatarImage';

export interface AvatarFallbackProps
  extends React.ComponentPropsWithoutRef<typeof AvatarPrimitive.Fallback> {
  showPortrait?: boolean;
}

export const AvatarFallback = React.forwardRef<
  React.ElementRef<typeof AvatarPrimitive.Fallback>,
  AvatarFallbackProps
>(({ className, children, showPortrait = true, ...props }, ref) => (
  <AvatarPrimitive.Fallback
    ref={ref}
    className={cn(
      'flex size-full items-center justify-center overflow-hidden bg-surface-2 text-sm font-medium text-muted-foreground',
      className,
    )}
    {...props}
  >
    {showPortrait ? <DefaultPortrait>{children}</DefaultPortrait> : children}
  </AvatarPrimitive.Fallback>
));
AvatarFallback.displayName = 'AvatarFallback';

export const DEFAULT_AVATAR_SRC = '/img/default-avatar.webp';

function DefaultPortrait({ children }: { children?: React.ReactNode }) {
  const [broken, setBroken] = React.useState(false);

  if (broken) return <>{children}</>;

  return (
    // eslint-disable-next-line @next/next/no-img-element -- static local asset; needs the `error` fallback `next/image` does not give.
    <img
      src={DEFAULT_AVATAR_SRC}
      alt=""
      aria-hidden
      loading="lazy"
      fetchPriority="low"
      className="size-full object-cover"
      onError={() => setBroken(true)}
    />
  );
}

export function initialsFrom(name: string | null | undefined): string {
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean);
  const a = parts[0]?.[0] ?? '';
  const b = parts[1]?.[0] ?? '';
  return (a + b).toUpperCase() || 'U';
}

export interface UserAvatarProps
  extends Omit<React.ComponentPropsWithoutRef<typeof AvatarPrimitive.Root>, 'children'> {
  name?: string | null;
  src?: string | null;
  fallbackClassName?: string;
}

export function UserAvatar({ name, src, className, fallbackClassName, ...props }: UserAvatarProps) {
  return (
    <Avatar className={className} {...props}>
      {src ? <AvatarImage src={src} alt="" /> : null}
      <AvatarFallback
        className={cn('bg-primary font-bold text-primary-foreground', fallbackClassName)}
      >
        {initialsFrom(name)}
      </AvatarFallback>
    </Avatar>
  );
}
