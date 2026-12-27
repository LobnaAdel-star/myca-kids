import { Globe, Mail, Phone } from 'lucide-react';
import Link from 'next/link';
import * as React from 'react';
import type { SiteChrome } from './chrome';
import { Container } from './container';
import { PaymentMethods } from './payment-methods';
import { SOCIAL_ICON } from './social-icons';

function Divider({ className }: { className?: string }) {
  return <div className={`h-px w-full bg-white/15 ${className ?? ''}`} />;
}

function ContactRow({ children }: { children: React.ReactNode }) {
  return <div className="flex items-center justify-end gap-3 py-2 text-sm">{children}</div>;
}

export function Footer({ chrome }: { chrome: SiteChrome }) {
  const year = new Date().getFullYear();
  const { footerLegal, footerColumns, contact, social, copyright } = chrome;

  return (
    <footer dir="rtl" className="mt-auto bg-brand-500 text-white">
      <Container className="flex flex-col gap-8 py-12">
        <nav
          aria-label="روابط عامة"
          className="flex flex-wrap items-center justify-center gap-x-5 gap-y-3"
        >
          {footerLegal.map((link, i) => (
            <React.Fragment key={link.href + link.label}>
              {i > 0 && <span aria-hidden className="h-2.5 w-px bg-white/25" />}
              <Link
                href={link.href}
                className="inline-flex min-h-11 items-center text-sm font-medium text-white/90 transition-colors hover:text-accent sm:min-h-0"
              >
                {link.label}
              </Link>
            </React.Fragment>
          ))}
        </nav>

        <Divider />

        <div className="flex flex-col justify-between gap-10 md:flex-row">
          {footerColumns.map((col) => (
            <div key={col.title} className="flex flex-col gap-4 text-end">
              <h2 className="text-xs font-semibold text-neutral-300">{col.title}</h2>
              <ul className="flex flex-col gap-3">
                {col.links.map((link) => (
                  <li key={link.href + link.label}>
                    <Link
                      href={link.href}
                      className="inline-flex min-h-11 items-center text-sm text-white/90 transition-colors hover:text-accent sm:min-h-0"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          <div className="flex max-w-[18rem] flex-col gap-4 text-end">
            <h2 className="text-xs font-semibold text-neutral-300">{'تواصل معنا'}</h2>
            <p className="text-sm leading-relaxed text-white/90">{contact.address}</p>
            <div>
              <ContactRow>
                <a
                  href={contact.phone.href}
                  dir="ltr"
                  className="inline-flex min-h-11 items-center text-white/90 transition-colors hover:text-accent sm:min-h-0"
                >
                  {contact.phone.label}
                </a>
                <Phone className="size-4 shrink-0 text-white/70" />
              </ContactRow>
              <Divider />
              <ContactRow>
                <a
                  href={contact.email.href}
                  className="inline-flex min-h-11 min-w-0 items-center text-white/90 transition-colors hover:text-accent sm:min-h-0"
                  suppressHydrationWarning
                >
                  {/* Split so Cloudflare Email Obfuscation does not rewrite the text node
                      to "[email protected]" and cause a hydration mismatch. */}
                  <span className="min-w-0 truncate">
                    {contact.email.label.split('@').flatMap((part, i) =>
                      i === 0 ? [part] : [<span key={i}>@</span>, part],
                    )}
                  </span>
                </a>
                <Mail className="size-4 shrink-0 text-white/70" />
              </ContactRow>
              <Divider />
              <ContactRow>
                <a
                  href={contact.website.href}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-11 min-w-0 items-center text-white/90 transition-colors hover:text-accent sm:min-h-0"
                >
                  <span className="min-w-0 truncate">{contact.website.label}</span>
                </a>
                <Globe className="size-4 shrink-0 text-white/70" />
              </ContactRow>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-center justify-between gap-6 sm:flex-row">
          {/* eslint-disable-next-line @next/next/no-img-element -- static brand SVG, no optimization needed */}
          <img
            src="/figma/header-footer/logo.svg"
            alt="MY-COMMUNICATION"
            width={181}
            height={50}
            className="h-11 w-auto"
          />
          <PaymentMethods />
        </div>

        <Divider />

        <div className="flex flex-col items-center gap-4">
          <p className="text-center text-xs text-white/90">
            {copyright} © {year}
          </p>
          <div className="flex items-center gap-4">
            {social.map((s) => {
              const Icon = SOCIAL_ICON[s.icon];
              return (
                <a
                  key={s.label}
                  href={s.href}
                  aria-label={s.label}
                  target="_blank"
                  rel="noreferrer"
                  className="text-white/80 transition-colors hover:text-accent"
                >
                  <Icon className="size-5" />
                </a>
              );
            })}
          </div>
        </div>
      </Container>
    </footer>
  );
}
