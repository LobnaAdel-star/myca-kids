'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { WhatsappIcon } from '@/components/blog/whatsapp-icon';
import { telecomLandingMessages as m } from '@/lib/kids/messages/telecom-landing';
import { buildTelecomWhatsAppHref } from '@/lib/kids/telecom-landing';

const REGISTRATION_SECTION_ID = 'register';

export function TelecomFloatingActions() {
  const pathname = usePathname() || '/kids/landing/telecom';
  const whatsappHref = buildTelecomWhatsAppHref({ pagePath: pathname });
  const [registrationInView, setRegistrationInView] = useState(false);

  useEffect(() => {
    const target = document.getElementById(REGISTRATION_SECTION_ID);
    if (!target) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          setRegistrationInView(entry.isIntersecting);
        }
      },
      { rootMargin: '0px 0px -35% 0px' },
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  const handleRegisterClick = () => {
    document
      .getElementById(REGISTRATION_SECTION_ID)
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="fixed bottom-5 start-5 z-50 flex items-center gap-2.5">
      {!registrationInView && (
        <button
          type="button"
          onClick={handleRegisterClick}
          className="telecom-btn-yellow min-h-[48px] px-5 text-sm font-extrabold shadow-lg transition-transform duration-200 hover:scale-105"
        >
          {m.home.primaryCta}
        </button>
      )}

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
