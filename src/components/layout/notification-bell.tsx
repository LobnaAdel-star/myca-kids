'use client';

import { Bell } from 'lucide-react';
import Link from 'next/link';
import { useUnreadNotificationCount } from '@/lib/api/queries';
import { useMe } from '@/lib/session';

export function NotificationBell() {
  const { data: me } = useMe();
  const { data: count } = useUnreadNotificationCount();

  if (!me) return null;

  const unread = count ?? 0;

  return (
    <Link
      href="/profile/notifications"
      aria-label={
        unread > 0 ? `الإشعارات — ${unread} غير مقروء` : 'الإشعارات'
      }
      className="relative inline-flex size-9 shrink-0 items-center justify-center rounded-full text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-brand-500"
    >
      <Bell className="size-6" aria-hidden />
      {unread > 0 && (
        <span
          className="absolute end-0.5 top-0.5 inline-flex min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-bold leading-4 text-white"
          aria-hidden
        >
          {unread > 9 ? '9+' : unread.toLocaleString('ar-EG-u-nu-latn')}
        </span>
      )}
    </Link>
  );
}
