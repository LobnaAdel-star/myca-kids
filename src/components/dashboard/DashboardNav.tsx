'use client';

import {
  Award,
  GraduationCap,
  Bell,
  BookMarked,
  LayoutDashboard,
  type LucideIcon,
  MonitorPlay,
  Receipt,
  Settings,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Card } from '@/components/ui';
import { cn } from '@/lib/utils/cn';

interface DashboardNavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  match?: string;
}

const NAV_ITEMS: DashboardNavItem[] = [
  { label: 'نظرة عامة', href: '/profile', icon: LayoutDashboard, match: '/profile' },
  { label: 'دوراتي', href: '/profile/courses', icon: MonitorPlay, match: '/profile/courses' },
  { label: 'كتيباتي', href: '/profile/booklets', icon: BookMarked, match: '/profile/booklets' },
  {
    label: 'الشهادات',
    href: '/profile/certificates',
    icon: Award,
    match: '/profile/certificates',
  },
  {
    label: 'الإشعارات',
    href: '/profile/notifications',
    icon: Bell,
    match: '/profile/notifications',
  },
  { label: 'طلباتي', href: '/profile/orders', icon: Receipt, match: '/profile/orders' },
  { label: 'معسكراتي', href: '/profile/bootcamps', icon: GraduationCap, match: '/profile/bootcamps' },
  {
    label: 'الإعدادات',
    href: '/profile/settings',
    icon: Settings,
    match: '/profile/settings',
  },
];

export function DashboardNav() {
  const pathname = usePathname();

  return (
    <Card className="min-w-0 overflow-hidden rounded-2xl border-0 p-1.5 lg:p-2">
      <nav aria-label="لوحة التعلّم">
        <ul className="scrollbar-hide flex snap-x snap-mandatory gap-1 overflow-x-auto overscroll-x-contain pb-0.5 lg:flex-col lg:gap-1 lg:divide-y lg:divide-border lg:overflow-visible lg:pb-0">
          {NAV_ITEMS.map((item) => {
            const active = item.match ? pathname === item.match : false;
            const Icon = item.icon;
            return (
              <li key={item.label} className="shrink-0 snap-start">
                <Link
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'flex h-11 items-center justify-start gap-2 whitespace-nowrap rounded-lg px-3 text-sm font-semibold text-primary transition-colors lg:h-10 lg:text-base',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
                    active ? 'bg-secondary-50' : 'hover:bg-surface-2',
                  )}
                >
                  <Icon
                    className={cn('size-4 shrink-0', active ? 'text-primary' : 'text-brand-300')}
                    aria-hidden
                  />
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </Card>
  );
}
