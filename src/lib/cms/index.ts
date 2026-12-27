import { cache } from 'react';
import { DEFAULT_PARTNERS, type Partner } from './content/partners';
import { cmsFetch } from './fetch';
import {
  legalPageQuery,
  landingPageQuery,
  navigationQuery,
  partnersQuery,
  seoDefaultsQuery,
  siteSettingsQuery,
} from './queries';
import { tagsFor } from './tags';
import type { LandingPage, LandingPageKind, LegalPage, Navigation, SeoDefaults, SiteSettings } from './types';

export async function getSiteSettings(): Promise<SiteSettings | null> {
  return cmsFetch<SiteSettings | null>({
    query: siteSettingsQuery,
    tags: tagsFor('siteSettings'),
    fallback: null,
  });
}

export const getSeoDefaults = cache(async (): Promise<SeoDefaults | null> =>
  cmsFetch<SeoDefaults | null>({
    query: seoDefaultsQuery,
    tags: tagsFor('seoDefaults'),
    fallback: null,
  }),
);

export async function getNavigation(): Promise<Navigation | null> {
  return cmsFetch<Navigation | null>({
    query: navigationQuery,
    tags: tagsFor('navigation'),
    fallback: null,
  });
}

export async function getLegalPage(slug: string): Promise<LegalPage | null> {
  return cmsFetch<LegalPage | null>({
    query: legalPageQuery,
    params: { slug },
    tags: tagsFor('legalPage', slug),
    fallback: null,
  });
}

export const getLandingPage = cache(async (slug: string, pageKind: LandingPageKind = 'bootcamp'): Promise<LandingPage | null> =>
  cmsFetch<LandingPage | null>({
    query: landingPageQuery,
    params: { slug, pageKind },
    tags: tagsFor('landingPage', slug),
    fallback: null,
  }),
);

export const getPartners = cache(async (): Promise<Partner[]> => {
  const rows = await cmsFetch<Partner[] | null>({
    query: partnersQuery,
    tags: tagsFor('partner'),
    fallback: null,
  });

  return rows?.length ? rows : DEFAULT_PARTNERS;
});

export { cmsFetch, type CmsFetchOptions } from './fetch';
export { cmsConfigured } from './config';
export { imageUrl } from './image';
export { CMS_TAG, docTag, tagsFor, typeTag } from './tags';
export type * from './types';
