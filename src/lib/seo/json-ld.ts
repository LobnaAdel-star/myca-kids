import type { BreadcrumbItem } from '@/components/layout/breadcrumb';
import type { SiteChrome } from '@/components/layout/chrome';
import { imageUrl, type SiteSettings } from '@/lib/cms';
import { SITE_URL } from './canonical';

const SITE_NAME = 'My-Communication';
const ORGANIZATION_ID = `${SITE_URL}/#organization`;

function isHttpUrl(value: string): boolean {
  return /^https?:\/\//i.test(value);
}

export function siteJsonLd(chrome: SiteChrome, settings: SiteSettings | null): string {
  const name = settings?.brandName?.trim() || SITE_NAME;
  const legalName = settings?.organization?.legalName?.trim();
  const telephone = chrome.contact.phone.href.replace(/^tel:/, '');
  const sameAs = [
    ...new Set(
      [...chrome.social.map((link) => link.href), ...(settings?.organization?.sameAs ?? [])]
        .map((url) => url.trim())
        .filter(isHttpUrl),
    ),
  ];
  const graph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        // An academy, not a generic company: EducationalOrganization is a subtype of Organization,
        // so every consumer that understands the broader type still reads it.
        '@type': 'EducationalOrganization',
        '@id': ORGANIZATION_ID,
        name,
        ...(legalName ? { legalName } : {}),
        url: SITE_URL,
        logo: imageUrl(settings?.logo, { width: 512 }) ?? `${SITE_URL}/icon-512.png`,
        ...(sameAs.length > 0 ? { sameAs } : {}),
        ...(/^\+\d+$/.test(telephone) ? { telephone } : {}),
      },
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        name,
        url: SITE_URL,
        inLanguage: 'ar',
        publisher: { '@id': ORGANIZATION_ID },
      },
    ],
  };

  return serializeJsonLd(graph);
}

export function serializeJsonLd(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}

export function organizationReference(): Record<string, unknown> {
  // Same @id as the graph's node, so it must carry the same type: two types for one @id is a
  // conflict, and five bootcamp pages use this as their provider.
  return { '@type': 'EducationalOrganization', '@id': ORGANIZATION_ID, name: SITE_NAME, url: SITE_URL };
}

export function breadcrumbJsonLd(items: BreadcrumbItem[], currentUrl: string): Record<string, unknown> {
  const trail: BreadcrumbItem[] = [{ label: 'الرئيسية', href: '/' }, ...items];
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: trail.map((crumb, index) => {
      const item = index === trail.length - 1 ? currentUrl : crumb.href && `${SITE_URL}${crumb.href}`;
      return { '@type': 'ListItem', position: index + 1, name: crumb.label, ...(item ? { item } : {}) };
    }),
  };
}
