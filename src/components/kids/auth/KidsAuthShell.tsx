import Link from 'next/link';
import type { ReactNode } from 'react';
import { kidsMessages } from '@/lib/kids/messages';
import { kidsPath } from '@/lib/kids/routing';

export function KidsAuthShell({
  title,
  subtitle,
  footer,
  children,
}: {
  title: string;
  subtitle?: string;
  footer?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="mx-auto flex w-full max-w-[32rem] flex-col gap-8 px-4 py-12 md:py-16">
      <Link href={kidsPath('')} className="me-auto w-[181px] max-w-[60%]">
        {/* eslint-disable-next-line @next/next/no-img-element -- static brand SVG, no optimization needed */}
        <img src="/kids/figma/logo-my-communication.png" alt={kidsMessages.logoAlt} width={181} height={50} className="block h-auto w-full" />
      </Link>
      <section className="flex flex-col gap-6 rounded-3xl bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-md)] md:p-8">
        <header className="flex flex-col gap-2">
          <h1 className="text-[length:var(--font-size-h3)] leading-tight font-extrabold">{title}</h1>
          {subtitle && <p className="text-base leading-relaxed text-[var(--text-secondary)]">{subtitle}</p>}
        </header>
        {children}
      </section>
      {footer && <div className="text-center text-sm text-[var(--text-secondary)]">{footer}</div>}
    </div>
  );
}
