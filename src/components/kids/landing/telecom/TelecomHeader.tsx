'use client';

import { Menu } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { KidsWave } from '@/components/kids/KidsWave';
import { telecomLandingMessages as m } from '@/lib/kids/messages/telecom-landing';
import { kidsTelecomLandingHref } from '@/lib/kids/routing';
import { extractAnchorId } from '@/lib/kids/telecom-landing';

export function TelecomHeader() {
  const homeHref = kidsTelecomLandingHref();
  const [activeAnchor, setActiveAnchor] = useState<string>('overview');

  const navLinks = [
    { href: `${homeHref}#overview`, id: 'overview', label: m.header.home },
    { href: `${homeHref}#about-course`, id: 'about-course', label: m.header.about },
    { href: `${homeHref}#benefits`, id: 'benefits', label: m.header.whatYouLearn },
    { href: `${homeHref}#faq`, id: 'faq', label: m.header.faq },
  ] as const;

  const handleNavClick = (event: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    const anchorId = extractAnchorId(href);
    if (!anchorId) return;
    const target = document.getElementById(anchorId);
    if (!target) return;
    event.preventDefault();
    setActiveAnchor(anchorId);
    window.history.replaceState(null, '', href);
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <header className="relative z-40 bg-[var(--telecom-hero-top)]">
      <div className="bg-[var(--brand-700)] text-white">
        <div className="kids-frame kids-frame--wide flex min-h-[76px] items-center justify-between gap-4 py-3 lg:min-h-[92px]">
          <Link
            href={`${homeHref}#overview`}
            onClick={(event) => handleNavClick(event, `${homeHref}#overview`)}
            aria-label={m.header.logoAlt}
            className="shrink-0"
          >
            <Image
              src="/kids/figma/logo-my-communication.png"
              alt=""
              width={705}
              height={204}
              priority
              className="h-auto w-32 lg:w-44"
              sizes="(min-width: 1024px) 176px, 128px"
            />
          </Link>

          <nav aria-label={m.header.navLabel} className="hidden items-center gap-7 lg:flex">
            {navLinks.map((link) => {
              const active = activeAnchor === link.id;
              return (
                <Link
                  key={link.id}
                  href={link.href}
                  onClick={(event) => handleNavClick(event, link.href)}
                  aria-current={active ? 'location' : undefined}
                  className={
                    active
                      ? 'inline-flex items-center gap-1.5 text-sm font-bold text-[var(--accent-500)]'
                      : 'text-sm font-bold text-white/95 transition-colors hover:text-[var(--accent-500)]'
                  }
                >
                  {active && <span aria-hidden="true" className="size-1.5 rounded-full bg-[var(--accent-500)]" />}
                  {link.label}
                </Link>
              );
            })}
          </nav>

          <div aria-hidden="true" className="hidden w-44 shrink-0 lg:block" />

          <div className="flex items-center lg:hidden">
            <Sheet>
              <SheetTrigger
                aria-label={m.header.menuLabel}
                className="inline-flex size-11 items-center justify-center rounded-xl border border-white/50 text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <Menu aria-hidden="true" className="size-5" />
              </SheetTrigger>
              <SheetContent data-theme="kids" side="right" dir="rtl" className="overflow-y-auto">
                <SheetTitle>{m.header.menuLabel}</SheetTitle>
                <nav aria-label={m.header.navLabel} className="mt-4 flex flex-col gap-2">
                  {navLinks.map((link) => (
                    <SheetClose key={link.id} asChild>
                      <Link
                        href={link.href}
                        onClick={(event) => handleNavClick(event, link.href)}
                        className="rounded-xl px-4 py-3 text-base font-bold text-foreground hover:bg-[var(--brand-50)]"
                      >
                        {link.label}
                      </Link>
                    </SheetClose>
                  ))}
                </nav>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
      <KidsWave className="block h-5 w-full rotate-180 text-[var(--brand-700)] lg:h-9" />
    </header>
  );
}
