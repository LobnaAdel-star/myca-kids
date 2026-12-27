import { cacheTag } from '@/lib/api/cache-tags';

export const CMS_TAG = 'cms';

export function typeTag(type: string): string {
  return cacheTag(CMS_TAG, type);
}

export function docTag(type: string, slug: string): string {
  return cacheTag(CMS_TAG, `${type}:${slug}`);
}

export function tagsFor(type: string, slug?: string | null): string[] {
  const tags = [CMS_TAG, typeTag(type)];
  if (slug) tags.push(docTag(type, slug));
  return tags;
}
