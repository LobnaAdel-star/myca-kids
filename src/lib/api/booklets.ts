import {
  courseParams,
  courseRefSegment,
  mapCourse,
  mapCourseSummary,
  pageFrom,
  paging,
  unwrap,
  type CourseListQuery,
  type PageQuery,
  type Raw,
} from './api';
import { apiAssetUrl } from './asset-url';
import { cacheTag } from './cache-tags';
import type { Http } from './http';
import { mediaUrl } from './media';
import type * as T from './types';

function str(v: unknown): string {
  return typeof v === 'string' ? v : '';
}

function idOf(v: unknown): T.ID {
  return v === undefined || v === null ? '' : String(v);
}

function list(v: unknown): Raw[] {
  return Array.isArray(v) ? (v as Raw[]) : [];
}

function mapCatalogueRef(r: unknown): T.CatalogueRef | null {
  if (!r || typeof r !== 'object') return null;
  const row = r as Raw;
  if (row.id === undefined || row.id === null) return null;
  return { id: idOf(row.id), title: str(row.title), slug: str(row.slug) || null };
}

function mapAccessVia(v: unknown): T.BookletAccessVia | null {
  return v === 'direct' || v === 'course' ? v : null;
}

function mapAccess(r: Raw): T.BookletAccess | null {
  if (typeof r.has_access !== 'boolean') return null;
  return {
    hasAccess: r.has_access,
    via: mapAccessVia(r.access_via),
    viaCourse: mapCatalogueRef(r.via_course),
  };
}

function positiveInt(v: unknown): number | null {
  return typeof v === 'number' && Number.isInteger(v) && v > 0 ? v : null;
}

function mapReading(v: unknown): T.BookletReading | null {
  if (!v || typeof v !== 'object') return null;
  const row = v as Raw;
  return {
    lastPage: positiveInt(row.last_page) ?? 1,
    percent: typeof row.percent === 'number' ? Math.max(0, Math.min(100, Math.round(row.percent))) : null,
    completedAt: str(row.completed_at) || null,
  };
}

function mapBookletSummary(r: Raw): T.BookletSummary {
  return {
    ...mapCourseSummary(r),
    progress: null,
    access: mapAccess(r),
    pages: positiveInt(r.pages),
    reading: mapReading(r.progress),
  };
}

function mapBooklet(r: Raw): T.Booklet {
  return {
    ...mapCourse(r),
    progress: null,
    access: mapAccess(r),
    pages: positiveInt(r.pages),
    sizeBytes: positiveInt(r.size),
    reading: mapReading(r.progress),
    linkedCourses: list(r.linked_courses).map(mapCourseSummary),
  };
}

export function bookletHref(booklet: { id: T.ID; slug?: string | null }): string {
  return `/booklets/${encodeURIComponent(booklet.slug?.trim() || String(booklet.id))}`;
}

export function bookletReadHref(booklet: { id: T.ID; slug?: string | null }): string {
  return `/read/${encodeURIComponent(booklet.slug?.trim() || String(booklet.id))}`;
}

export async function getBooklets(
  http: Http,
  query: CourseListQuery = {},
): Promise<T.Page<T.BookletSummary>> {
  const { page, per_page } = paging(query, 12);
  const body = await http<Raw>('GET', '/booklets', {
    query: { page, per_page, ...courseParams(query) },
    next: { revalidate: 600, tags: ['booklets'] },
  });
  return pageFrom(body, mapBookletSummary, page);
}

export async function getBooklet(http: Http, ref: string): Promise<T.Booklet> {
  const body = await http<Raw>('GET', `/booklets/${courseRefSegment(ref)}`, {
    next: { revalidate: 3600, tags: [cacheTag('booklet', ref), 'booklets'] },
  });
  return mapBooklet(unwrap(body, `Booklet "${ref}"`));
}

export async function getMyBooklets(
  http: Http,
  query: PageQuery = {},
): Promise<T.Page<T.BookletSummary>> {
  const { page, per_page } = paging(query, 24);
  const body = await http<Raw>('GET', '/my/booklets', { query: { page, per_page } });
  return pageFrom(body, mapBookletSummary, page);
}

export async function getBookletReader(http: Http, ref: string): Promise<T.BookletReader> {
  const data = unwrap(await http<Raw>('GET', `/booklets/${courseRefSegment(ref)}/reader`), 'Booklet reader');
  const booklet: Raw = data.booklet ?? {};
  const access: Raw = data.access ?? {};
  const watermark: Raw = data.watermark ?? {};

  return {
    booklet: {
      id: idOf(booklet.id),
      slug: str(booklet.slug),
      title: str(booklet.title),
      pages: positiveInt(booklet.pages),
      sizeBytes: positiveInt(booklet.size),
      thumbnailUrl: mediaUrl(booklet.thumbnail),
    },
    access: {
      hasAccess: access.has_access === true,
      via: mapAccessVia(access.via),
      viaCourse: mapCatalogueRef(access.via_course),
    },
    watermark: {
      name: str(watermark.name),
      email: str(watermark.email),
      ref: str(watermark.ref),
    },
    reading: mapReading(data.progress) ?? { lastPage: 1, percent: null, completedAt: null },
  };
}

export async function getBookletReadLink(http: Http, bookletId: T.ID): Promise<T.BookletReadLink> {
  const data = unwrap(
    await http<Raw>('POST', `/booklets/${courseRefSegment(bookletId)}/read-link`, { body: {} }),
    'Booklet read link',
  );
  return { url: apiAssetUrl(str(data.path)), expiresAt: str(data.expires_at) || null };
}

export async function saveBookletPosition(
  http: Http,
  bookletId: T.ID,
  lastPage: number,
): Promise<T.BookletReading | null> {
  const body = await http<Raw>('PUT', `/booklets/${courseRefSegment(bookletId)}/read-position`, {
    body: { last_page: lastPage },
  });
  return mapReading(body?.data);
}

export interface BookletRef {
  id: T.ID;
  slug: string;
  updatedAt: string | null;
}

export async function getBookletRefs(http: Http): Promise<BookletRef[]> {
  const refs: BookletRef[] = [];

  for (let page = 1; page <= 3; page += 1) {
    const body = await http<Raw>('GET', '/booklets', {
      query: { page, per_page: 100 },
      next: { revalidate: 3600, tags: ['booklets'] },
    });
    for (const row of list(body?.data)) {
      refs.push({ id: idOf(row.id), slug: str(row.slug), updatedAt: str(row.updated_at) || null });
    }
    if (body?.meta?.has_more !== true) break;
  }
  return refs;
}
