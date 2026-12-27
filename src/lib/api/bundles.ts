import { mapCourseSummary, pageFrom, paging, unwrap, type PageQuery, type Raw } from './api';
import { cacheTag } from './cache-tags';
import type { Http } from './http';
import { baseCurrency, fromMajor } from './money';
import { mediaUrl } from './media';
import type * as T from './types';

function obj(value: unknown): Raw { return value && typeof value === 'object' ? value as Raw : {}; }
function str(value: unknown): string { return typeof value === 'string' ? value : ''; }
function num(value: unknown): number { const result = Number(value); return Number.isFinite(result) ? result : 0; }
function ids(value: unknown): T.ID[] { return Array.isArray(value) ? value.map(String) : []; }
function money(value: unknown) { return fromMajor(num(value), baseCurrency()); }

function mapBundleSummary(value: Raw): T.BundleSummary {
  const pricing = obj(value.pricing);
  const types = obj(value.types);
  return {
    id: String(value.id ?? ''), title: str(value.title), slug: str(value.slug), thumbnailUrl: mediaUrl(value.thumbnail), isAvailable: value.is_available !== false,
    pricing: { price: money(pricing.price), effectivePrice: money(pricing.effective_price), itemsValue: money(pricing.items_value), savings: money(pricing.savings), discountFlag: pricing.discount_flag === true },
    itemsCount: num(value.items_count), types: { courses: num(types.courses), booklets: num(types.booklets) },
  };
}

function mapBundle(value: Raw): T.Bundle {
  const summary = mapBundleSummary(value);
  return {
    ...summary,
    shortDescription: str(value.short_description) || null,
    description: str(value.description) || null,
    metaTitle: str(value.meta_title) || null,
    metaDescription: str(value.meta_description) || null,
    metaKeywords: str(value.meta_keywords).split(',').map((keyword) => keyword.trim()).filter(Boolean),
    items: Array.isArray(value.items)
      ? value.items.map((item) => {
        const rawItem = obj(item);
        return {
          ...mapCourseSummary(rawItem),
          includedWithCourseId: rawItem.included_with_course_id == null ? null : String(rawItem.included_with_course_id),
        };
      })
      : [],
    ownedCourseIds: Array.isArray(value.owned_course_ids) ? ids(value.owned_course_ids) : null,
  };
}

export function bundleHref(bundle: Pick<T.BundleSummary, 'id' | 'slug'>): string { return `/bundles/${encodeURIComponent(bundle.slug || String(bundle.id))}`; }

export async function getBundles(http: Http, query: PageQuery = {}): Promise<T.Page<T.BundleSummary>> {
  const { page, per_page } = paging(query, 12);
  const body = await http<Raw>('GET', '/bundles', { query: { page, per_page }, next: { revalidate: 600, tags: ['bundles'] } });
  return pageFrom(body, mapBundleSummary, page);
}

export async function getBundle(http: Http, slug: string): Promise<T.Bundle> {
  const body = await http<Raw>('GET', `/bundles/${encodeURIComponent(slug)}`, { next: { revalidate: 3600, tags: ['bundles', cacheTag('bundle', slug)] } });
  return mapBundle(unwrap(body, `Bundle "${slug}"`));
}

export async function getBundleRefs(http: Http): Promise<Array<Pick<T.BundleSummary, 'id' | 'slug'>>> {
  const refs: Array<Pick<T.BundleSummary, 'id' | 'slug'>> = [];
  for (let page = 1; page <= 100; page += 1) {
    const result = await getBundles(http, { cursor: String(page), limit: 100 });
    refs.push(...result.data.map(({ id, slug }) => ({ id, slug })));
    if (!result.hasMore) break;
  }
  return refs;
}
