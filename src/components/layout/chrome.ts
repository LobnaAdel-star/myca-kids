import { getNavigation, getSiteSettings } from '@/lib/cms';
import type { CmsLink, CmsSocialLink } from '@/lib/cms';
import {
  FOOTER_COLUMNS,
  FOOTER_CONTACT,
  FOOTER_COPYRIGHT,
  FOOTER_LEGAL,
  PRIMARY_NAV,
  type NavLink,
} from './nav-config';

const WHATSAPP_FALLBACK = '962782626313';

/** WhatsApp for the course and bootcamp landings (isLandingPath); the rest of the site keeps the CMS number. */
export const LANDING_WHATSAPP = '962797435966';

export interface FooterColumn {
  title: string;
  links: NavLink[];
}

export interface ContactDetails {
  address: string;
  phone: { label: string; href: string };
  email: { label: string; href: string };
  website: { label: string; href: string };
}

export interface SocialLink {
  label: string;
  href: string;
  icon: CmsSocialLink['platform'];
}

export interface SiteChrome {
  primaryNav: NavLink[];
  footerLegal: NavLink[];
  footerColumns: FooterColumn[];
  contact: ContactDetails;
  social: SocialLink[];
  whatsappNumber: string;
  copyright: string;
}

function toNavLink(link: CmsLink): NavLink {
  return {
    label: link.label,
    href: link.href,
    external: link.external || undefined,
    triggerOnly: link.triggerOnly || undefined,
    children: link.children?.length ? link.children.map(toNavLink) : undefined,
  };
}

function navOr(links: CmsLink[] | null | undefined, fallback: NavLink[]): NavLink[] {
  return links?.length ? links.map(toNavLink) : fallback;
}

const PLATFORM_LABEL: Record<CmsSocialLink['platform'], string> = {
  instagram: 'Instagram',
  twitter: 'X (Twitter)',
  linkedin: 'LinkedIn',
  facebook: 'Facebook',
  youtube: 'YouTube',
  telegram: 'Telegram',
  whatsapp: 'WhatsApp',
};

function digits(value: string): string {
  return value.replace(/\D/g, '').replace(/^00/, '');
}

export async function getSiteChrome(): Promise<SiteChrome> {
  const [nav, settings] = await Promise.all([getNavigation(), getSiteSettings()]);

  const contact = settings?.contact;
  const phone = contact?.phone?.trim();
  const email = contact?.email?.trim();
  const website = contact?.website?.trim();

  return {
    primaryNav: navOr(nav?.header, PRIMARY_NAV),
    footerLegal: navOr(nav?.footerLegal, FOOTER_LEGAL),
    footerColumns: nav?.footerColumns?.length
      ? nav.footerColumns.map((column) => ({
          title: column.title,
          links: column.links?.map(toNavLink) ?? [],
        }))
      : FOOTER_COLUMNS,

    contact: {
      address: contact?.address?.trim() || FOOTER_CONTACT.address,
      phone: phone
        ? { label: phone, href: `tel:+${digits(phone)}` }
        : { ...FOOTER_CONTACT.phone },
      email: email ? { label: email, href: `mailto:${email}` } : { ...FOOTER_CONTACT.email },
      website: website
        ? { label: website.replace(/^https?:\/\//, '').replace(/\/$/, ''), href: website }
        : { ...FOOTER_CONTACT.website },
    },

    social: (settings?.social ?? []).map((link) => ({
      label: PLATFORM_LABEL[link.platform] ?? link.platform,
      href: link.url,
      icon: link.platform,
    })),

    whatsappNumber: digits(settings?.whatsappNumber ?? '') || WHATSAPP_FALLBACK,
    copyright: settings?.copyright?.trim() || FOOTER_COPYRIGHT,
  };
}
