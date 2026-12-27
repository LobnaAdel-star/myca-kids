'use client';

import {
  Award,
  Bell,
  BookOpen,
  ChevronDown,
  GraduationCap,
  LogOut,
  Receipt,
  User as UserIcon,
} from 'lucide-react';
import Link from 'next/link';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Skeleton,
  UserAvatar,
} from '@/components/ui';
import { useMe, useSignOut } from '@/lib/session';

export function UserMenu({ onNavigate }: { onNavigate?: () => void } = {}) {
  const { data: me, isLoading } = useMe();
  const { signOut, isSigningOut } = useSignOut();

  if (isLoading) {
    return <Skeleton className="h-9 w-16 rounded-full bg-white/15" />;
  }

  if (!me) {
    return (
      <div className="flex items-center gap-1">
        <Link
          href="/login"
          onClick={onNavigate}
          className="inline-flex h-9 items-center justify-center rounded-full px-3 text-sm/5 font-semibold text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          تسجيل الدخول
        </Link>
        <Link
          href="/register"
          onClick={onNavigate}
          className="inline-flex h-9 items-center justify-center rounded-full bg-white px-3 text-sm/5 font-semibold text-brand-500 transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-brand-500"
        >
          إنشاء حساب
        </Link>
      </div>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="group flex items-center gap-1 rounded-full text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-brand-500"
          aria-label="قائمة الحساب"
        >
          <UserAvatar
            name={me.name}
            src={me.imageUrl}
            className="size-9"
            fallbackClassName="bg-accent text-sm text-accent-foreground"
          />
          <ChevronDown
            className="size-6 transition-transform group-data-[state=open]:rotate-180"
            aria-hidden
          />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>
          <span className="block truncate font-semibold text-foreground">{me.name}</span>
          {me.username !== null && (
            <span dir="ltr" className="block truncate text-start font-normal">
              @{me.username}
            </span>
          )}
          <span className="block truncate font-normal">{me.email}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/profile/learning">
            <BookOpen /> دوراتي
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/profile/certificates">
            <Award /> الشهادات
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/profile/orders">
            <Receipt /> طلباتي
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/profile/notifications">
            <Bell /> الإشعارات
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/profile">
            <UserIcon /> الملف الشخصي
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href={me.isInstructor ? '/instructor' : '/become-instructor'}>
            <GraduationCap /> {me.isInstructor ? 'مساحة المدرّب' : 'انضم كمدرّب'}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={(e) => e.preventDefault()} disabled={isSigningOut}>
          <button
            type="button"
            onClick={() => void signOut()}
            className="flex w-full items-center gap-2"
          >
            <LogOut /> {isSigningOut ? 'جارٍ تسجيل الخروج…' : 'تسجيل الخروج'}
          </button>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
