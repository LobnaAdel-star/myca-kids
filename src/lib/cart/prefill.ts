import { getCourse } from '../api/api';
import { getBooklet } from '../api/booklets';
import type { Http } from '../api/http';
import type { Course } from '../api/types';
import { MAX_CART_ITEMS, type CartItem } from './types';

type CatalogueEntry = Pick<Course, 'id' | 'slug' | 'title' | 'thumbnailUrl'>;

async function resolveEntry(http: Http, ref: string): Promise<CatalogueEntry | null> {
  return (await getCourse(http, ref).catch(() => null))
    ?? (await getBooklet(http, ref).catch(() => null));
}

export async function prefillCourseItems(http: Http, refs: string[]): Promise<CartItem[]> {
  const wanted = [...new Set(refs.map((ref) => String(ref).trim()).filter(Boolean))]
    .slice(0, MAX_CART_ITEMS);
  const entries = await Promise.all(wanted.map((ref) => resolveEntry(http, ref)));
  return entries
    .filter((entry): entry is CatalogueEntry => entry !== null)
    .map((entry): CartItem => ({
      type: 'course',
      id: String(entry.id),
      slug: entry.slug,
      title: entry.title,
      thumbnailUrl: entry.thumbnailUrl,
    }));
}
