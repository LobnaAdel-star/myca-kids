'use client';

import { ArrowRight, ChevronDown, ChevronLeft, Menu, Search, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import * as React from 'react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui';
import { useMe } from '@/lib/session';
import { cn } from '@/lib/utils/cn';
import { CourseSearchBox } from '@/components/course/CourseSearchBox';
import { NavCrawl } from './nav-crawl';
import { NotificationBell } from './notification-bell';
import { CartButton } from './cart-button';
import { Container } from './container';
import { type NavLink } from './nav-config';
import { UserMenu } from './user-menu';

const ICON_BUTTON =
  'inline-flex size-9 shrink-0 items-center justify-center rounded-full text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent';

function Logo({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      aria-label="أكاديمية اتصالاتي — الصفحة الرئيسية"
      className={cn('flex items-center', className)}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- static brand SVG, no optimization needed */}
      <img
        src="/figma/header-footer/logo.svg"
        alt="MY-COMMUNICATION"
        width={150}
        height={41}
        className="h-9 w-auto"
      />
    </Link>
  );
}

function useNavFits() {
  const slotRef = React.useRef<HTMLDivElement>(null);
  const navRef = React.useRef<HTMLElement>(null);
  const [fits, setFits] = React.useState(true);

  React.useEffect(() => {
    const slot = slotRef.current;
    const nav = navRef.current;
    if (!slot || !nav) return;
    const observer = new ResizeObserver(() => setFits(nav.offsetWidth <= slot.clientWidth));
    observer.observe(slot);
    observer.observe(nav);
    return () => observer.disconnect();
  }, []);

  return { slotRef, navRef, fits };
}

function useHeaderSearch() {
  const [open, setOpen] = React.useState(false);
  const panelRef = React.useRef<HTMLDivElement>(null);
  const toggleRef = React.useRef<HTMLButtonElement>(null);

  React.useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      const target = event.target as Node;
      if (panelRef.current?.contains(target) || toggleRef.current?.contains(target)) return;
      setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      setOpen(false);
      toggleRef.current?.focus();
    }
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return { open, setOpen, panelRef, toggleRef };
}

function isActive(pathname: string, href: string): boolean {
  if (href === '/') return pathname === '/';
  return pathname === href || pathname.startsWith(`${href}/`);
}

function navItemClass(active: boolean): string {
  return cn(
    'relative whitespace-nowrap rounded-sm text-sm/5 text-white transition-[font-weight,opacity]',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
    'after:absolute after:inset-x-0 after:-bottom-1 after:h-[1.5px] after:rounded-full after:bg-white after:transition-opacity',
    active ? 'font-bold after:opacity-100' : 'font-normal after:opacity-0 hover:after:opacity-60',
  );
}

function externalProps(link: NavLink) {
  return link.external ? ({ target: '_blank', rel: 'noopener noreferrer' } as const) : {};
}

function branchActive(pathname: string, link: NavLink): boolean {
  if (!link.triggerOnly && !link.external && isActive(pathname, link.href)) return true;
  return (link.children ?? []).some((child) => branchActive(pathname, child));
}

function menuEntries(link: NavLink): NavLink[] {
  const children = link.children ?? [];
  return link.triggerOnly ? children : [{ ...link, children: undefined }, ...children];
}

interface HoverHandlers {
  onPointerEnter: () => void;
  onPointerLeave: () => void;
}

function DropdownEntries({
  links,
  pathname,
  hover,
}: {
  links: NavLink[];
  pathname: string;
  hover: HoverHandlers;
}) {
  return links.map((item) => {
    const key = `${item.href}|${item.label}`;
    if (item.children) {
      return (
        <DropdownMenuSub key={key}>
          <DropdownMenuSubTrigger
            className={cn(branchActive(pathname, item) && 'font-semibold text-primary')}
          >
            {item.label}
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent sideOffset={6} className="min-w-56" {...hover}>
            <DropdownEntries links={menuEntries(item)} pathname={pathname} hover={hover} />
          </DropdownMenuSubContent>
        </DropdownMenuSub>
      );
    }
    const Tag = item.external ? 'a' : Link;
    const active = !item.external && isActive(pathname, item.href);
    return (
      <DropdownMenuItem key={key} asChild>
        <Tag
          href={item.href}
          {...externalProps(item)}
          aria-current={active ? 'page' : undefined}
          className={cn(active && 'font-semibold text-primary')}
        >
          {item.label}
        </Tag>
      </DropdownMenuItem>
    );
  });
}

function NavDropdown({ link, pathname }: { link: NavLink; pathname: string }) {
  const [open, setOpen] = React.useState(false);
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const active = branchActive(pathname, link);

  const clear = React.useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  }, []);
  React.useEffect(() => clear, [clear]);

  const hoverOpen = () => {
    clear();
    setOpen(true);
  };
  const hoverClose = () => {
    clear();
    timer.current = setTimeout(() => setOpen(false), 150);
  };
  const hover = { onPointerEnter: hoverOpen, onPointerLeave: hoverClose };

  return (
    <DropdownMenu
      open={open}
      onOpenChange={(next) => {
        clear();
        setOpen(next);
      }}
    >
      <div className="flex items-center" onPointerEnter={hoverOpen} onPointerLeave={hoverClose}>
        <DropdownMenuTrigger className={cn(navItemClass(active), 'inline-flex items-center gap-1')}>
          {link.label}
          <ChevronDown
            className="size-4 transition-transform data-[state=open]:rotate-180"
            aria-hidden
          />
        </DropdownMenuTrigger>
      </div>
      <DropdownMenuContent
        align="start"
        sideOffset={30}
        className="min-w-56"
        {...hover}
      >
        <DropdownEntries links={menuEntries(link)} pathname={pathname} hover={hover} />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function MobileNavLink({
  link,
  pathname,
  className,
  ...rest
}: {
  link: NavLink;
  pathname: string;
  className?: string;
}) {
  const Tag = link.external ? 'a' : Link;
  const active = !link.external && isActive(pathname, link.href);
  return (
    <Tag
      href={link.href}
      {...externalProps(link)}
      {...rest}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'rounded-md px-3 py-2.5 text-sm font-semibold transition-colors',
        active ? 'bg-surface-2 text-primary' : 'text-foreground hover:bg-surface-2',
        className,
      )}
    >
      {link.label}
    </Tag>
  );
}

function MobileNavEntries({
  links,
  pathname,
  onOpenSubmenu,
  className,
}: {
  links: NavLink[];
  pathname: string;
  onOpenSubmenu: (link: NavLink) => void;
  className?: string;
}) {
  return links.map((link) =>
    link.children ? (
      <button
        key={`${link.href}|${link.label}`}
        type="button"
        onClick={() => onOpenSubmenu(link)}
        className={cn(
          'inline-flex items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-start text-sm font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
          className,
        )}
      >
        {link.label}
        <ChevronLeft className="size-4 shrink-0 text-muted-foreground" aria-hidden />
      </button>
    ) : (
      <SheetClose asChild key={`${link.href}|${link.label}`}>
        <MobileNavLink link={link} pathname={pathname} className={className} />
      </SheetClose>
    ),
  );
}

export function Header({ nav }: { nav: NavLink[] }) {
  const pathname = usePathname();
  const [open, setOpen] = React.useState(false);
  const [trail, setTrail] = React.useState<NavLink[]>([]);
  const submenu = trail.at(-1);
  const openSubmenu = (link: NavLink) => setTrail((current) => [...current, link]);
  const { data: me } = useMe();
  const { slotRef, navRef, fits } = useNavFits();
  const {
    open: searchOpen,
    setOpen: setSearchOpen,
    panelRef: searchPanelRef,
    toggleRef: searchToggleRef,
  } = useHeaderSearch();
  const searchPanelId = React.useId();

  return (
    <header dir="rtl" className="sticky top-0 z-[var(--z-header)] pt-4">
      <Container className="relative max-w-[var(--layout-header-max)]">
        <div className="flex h-16 items-center justify-between gap-4 rounded-full border border-brand-400/70 bg-brand-500 px-4 py-1.5 text-white backdrop-blur-[20px]">
          <Logo className="shrink-0" />

          <div
            ref={slotRef}
            className="hidden min-w-0 flex-1 self-stretch overflow-hidden lg:flex lg:items-center lg:justify-center"
          >
            <nav
              ref={navRef}
              className={cn('flex w-max shrink-0 items-center gap-4 px-1', !fits && 'invisible')}
              aria-label="التنقل الرئيسي"
            >
              {nav.map((link) => {
                if (link.children) {
                  return <NavDropdown key={link.href} link={link} pathname={pathname} />;
                }
                const active = !link.external && isActive(pathname, link.href);
                const Tag = link.external ? 'a' : Link;
                return (
                  <Tag
                    key={link.href}
                    href={link.href}
                    {...externalProps(link)}
                    aria-current={active ? 'page' : undefined}
                    className={navItemClass(active)}
                  >
                    {link.label}
                  </Tag>
                );
              })}
            </nav>
          </div>

          <NavCrawl nav={nav} />

          <div className="flex shrink-0 items-center">
            <button
              ref={searchToggleRef}
              type="button"
              onClick={() => setSearchOpen((value) => !value)}
              aria-label={searchOpen ? 'إغلاق البحث' : 'البحث'}
              aria-expanded={searchOpen}
              aria-controls={searchPanelId}
              className={cn(ICON_BUTTON, 'hidden sm:inline-flex')}
            >
              {searchOpen ? (
                <X className="size-[22px]" aria-hidden />
              ) : (
                <Search className="size-[22px]" aria-hidden />
              )}
            </button>

            <CartButton className="size-9" />

            {me && <NotificationBell />}
            <div className={cn('hidden sm:block', me && 'ms-1.5')}>
              <UserMenu />
            </div>

            <Sheet
              open={open}
              onOpenChange={(next) => {
                setOpen(next);
                if (!next) setTrail([]);
              }}
            >
              <SheetTrigger asChild>
                <button
                  type="button"
                  aria-label="فتح القائمة"
                  className={cn(
                    'ms-1 inline-flex size-10 items-center justify-center rounded-full text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
                    fits && 'lg:hidden',
                  )}
                >
                  <Menu className="size-5" />
                </button>
              </SheetTrigger>
              <SheetContent
                side="left"
                className="flex w-80 flex-col gap-4"
                onOpenAutoFocus={(event) => event.preventDefault()}
              >
                <SheetHeader>
                  <SheetTitle>القائمة</SheetTitle>
                </SheetHeader>
                <CourseSearchBox onNavigate={() => setOpen(false)} />
                {submenu ? (
                  <nav className="flex flex-col gap-1" aria-label={submenu.label}>
                    <button
                      type="button"
                      onClick={() => setTrail((current) => current.slice(0, -1))}
                      className="mb-1 inline-flex items-center gap-2 rounded-lg px-3 py-2.5 text-start text-sm font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <ArrowRight className="size-4 shrink-0" aria-hidden />
                      {submenu.label}
                    </button>
                    {!submenu.triggerOnly && (
                      <SheetClose asChild>
                        <MobileNavLink link={submenu} pathname={pathname} />
                      </SheetClose>
                    )}
                    <MobileNavEntries
                      links={submenu.children ?? []}
                      pathname={pathname}
                      onOpenSubmenu={openSubmenu}
                      className="font-normal"
                    />
                  </nav>
                ) : (
                  <nav className="flex flex-col gap-1" aria-label="قائمة الجوال">
                    <MobileNavEntries links={nav} pathname={pathname} onOpenSubmenu={openSubmenu} />
                  </nav>
                )}
                <div className="mt-auto rounded-2xl bg-brand-500 p-4 text-white">
                  <UserMenu onNavigate={() => setOpen(false)} />
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>

        {searchOpen && (
          <div
            ref={searchPanelRef}
            id={searchPanelId}
            className="absolute inset-x-4 top-full pt-2 sm:inset-x-6"
          >
            <CourseSearchBox
              autoFocus
              onNavigate={() => setSearchOpen(false)}
              className="mx-auto max-w-2xl rounded-full shadow-lg"
            />
          </div>
        )}
      </Container>
    </header>
  );
}
