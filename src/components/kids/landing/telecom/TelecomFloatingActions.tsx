'use client';

import { usePathname } from 'next/navigation';
import { WhatsappIcon } from '@/components/blog/whatsapp-icon';
import { buildTelecomWhatsAppHref } from '@/lib/kids/telecom-landing';

export function TelecomFloatingActions() {
  const pathname = usePathname() || '/kids/landing/telecom';
  const whatsappHref = buildTelecomWhatsAppHref({ pagePath: pathname });

  return (
    <div className="fixed bottom-5 start-5 z-50 flex items-center gap-2.5">
      <a
        href={whatsappHref}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="تواصل معنا عبر واتساب"
        className="group relative inline-flex size-14 items-center justify-center rounded-full bg-[var(--telecom-wa)] text-white shadow-lg transition-transform duration-200 hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[var(--telecom-wa)]"
      >
        <span
          aria-hidden="true"
          className="telecom-wa-ring pointer-events-none absolute inset-0 rounded-full bg-[var(--telecom-wa)]"
        />
        <WhatsappIcon aria-hidden="true" className="relative z-10 size-7" />
        <span className="pointer-events-none absolute start-16 hidden whitespace-nowrap rounded-full bg-[var(--neutral-950)] px-3.5 py-1.5 text-xs font-bold text-white opacity-0 shadow-md transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100 sm:block">
          تواصل معنا واتساب
        </span>
      </a>
    </div>
  );
}
