'use client';

import { Menu } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { kidsMessages as m } from '@/lib/kids/messages';
import { kidsCoursesHref, kidsPath } from '@/lib/kids/routing';
import { useMe, useSignOut } from '@/lib/session';
import { KidsWave } from './KidsWave';

const links = [
  { href: kidsPath(''), label: m.navHome },
  { href: kidsCoursesHref(), label: m.navCourses },
  { href: `${kidsPath('')}#why-us`, label: m.navWhy },
  { href: `${kidsPath('')}#steps`, label: m.navSteps },
  { href: `${kidsPath('')}#faq`, label: m.navFaq },
  { href: kidsPath('/contact'), label: m.navContact },
];

const loginHref = '/kids/login?returnUrl=%2Fkids';
const actionClass = 'kids-yellow-action shrink-0 px-6';

function AccountActions({ mobile = false }: { mobile?: boolean }) {
  const { data: me, isLoading } = useMe();
  const { signOut, isSigningOut } = useSignOut();
  const closeOnNavigate = (node: ReactNode) => (mobile ? <SheetClose asChild>{node}</SheetClose> : node);

  if (isLoading) {
    return <span aria-hidden="true" className="inline-block h-10 w-36" />;
  }

  if (!me) {
    return closeOnNavigate(<Link href={loginHref} className={actionClass}>{m.signIn.login}</Link>);
  }

  return (
    <>
      {closeOnNavigate(<Link href={kidsCoursesHref()} className={actionClass}>{m.signIn.myCourses}</Link>)}
      <button
        type="button"
        disabled={isSigningOut}
        onClick={() => void signOut({ redirectTo: kidsPath('') })}
        className={actionClass}
      >
        {isSigningOut ? m.signIn.loggingOut : m.signIn.logout}
      </button>
    </>
  );
}

export function KidsHeader() {
  const pathname = usePathname();

  return (
    <header data-theme="kids" className="relative z-40 bg-white">
      <div className="bg-[var(--brand-700)] text-white">
        <div className="kids-frame kids-frame--wide flex min-h-20 items-center justify-between gap-4 lg:min-h-[120px] lg:pt-6">
          <Link href={kidsPath('')} aria-label={m.logoAlt} className="shrink-0">
            <Image src="/kids/figma/logo-my-communication.png" alt="" width={705} height={204} className="h-auto w-36 lg:w-48" sizes="(min-width: 1024px) 192px, 144px" />
          </Link>
          <nav aria-label={m.footerNavLabel} className="hidden items-center gap-4 lg:flex">
            {links.map((link) => (
              <Link key={link.href} href={link.href} aria-current={pathname === link.href ? 'page' : undefined} className="text-sm font-bold hover:text-[var(--accent-500)] aria-[current=page]:text-[var(--accent-500)]">
                {link.label}
              </Link>
            ))}
          </nav>
          <div className="hidden items-center gap-3 lg:flex">
            <Link href={kidsCoursesHref()} className={actionClass}>{m.navCta}</Link>
            <AccountActions />
          </div>
          <Sheet>
            <SheetTrigger aria-label={m.navMenu} className="inline-flex size-12 items-center justify-center rounded-2xl border border-white/60 focus-visible:outline-2 focus-visible:outline-offset-4 lg:hidden">
              <Menu aria-hidden="true" className="size-6" />
            </SheetTrigger>
            <SheetContent data-theme="kids" side="right" dir="rtl" className="overflow-y-auto">
              <SheetTitle>{m.navMenu}</SheetTitle>
              <nav aria-label={m.footerNavLabel} className="flex flex-col gap-1">
                {links.map((link) => (
                  <SheetClose key={link.href} asChild>
                    <Link href={link.href} aria-current={pathname === link.href ? 'page' : undefined} className="rounded-xl px-3 py-2 font-bold hover:bg-[var(--brand-50)] aria-[current=page]:text-primary">
                      {link.label}
                    </Link>
                  </SheetClose>
                ))}
              </nav>
              <SheetClose asChild><Link href={kidsCoursesHref()} className={actionClass}>{m.navCta}</Link></SheetClose>
              <AccountActions mobile />
            </SheetContent>
          </Sheet>
        </div>
      </div>
      <KidsWave className="block h-6 w-full rotate-180 text-[var(--brand-700)] lg:h-12" />
    </header>
  );
}
