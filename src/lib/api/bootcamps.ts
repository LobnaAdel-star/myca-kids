import { pageFrom, paging, unwrap, type PageQuery, type Raw } from './api';
import { cacheTag } from './cache-tags';
import type { Http } from './http';
import { baseCurrency, fromMajor } from './money';
import { mediaUrl } from './media';
import type { OpenEnrolmentDetails } from '../cart/types';
import type * as T from './types';

function obj(value: unknown): Raw { return value && typeof value === 'object' ? value as Raw : {}; }
function str(value: unknown): string { return typeof value === 'string' ? value : ''; }
function nullable(value: unknown): string | null { const result = str(value); return result || null; }
function numberOrNull(value: unknown): number | null { if (value === null || value === undefined || value === '') return null; const result = Number(value); return Number.isFinite(result) ? result : null; }
function bool(value: unknown): boolean { return value === true; }
function list(value: unknown): Raw[] { return Array.isArray(value) ? value.map(obj) : []; }
function money(value: unknown): T.Money | null { const amount = numberOrNull(value); return amount === null ? null : fromMajor(amount, baseCurrency()); }

function mapTerm(value: Raw): T.BootcampTerm { return { name: str(value.name), slug: str(value.slug), description: nullable(value.description) }; }

function mapPricing(value: Raw): T.BootcampPricing {
  return { price: money(value.price), salePrice: money(value.sale_price), effectivePrice: money(value.effective_price), isFree: bool(value.is_free), onSale: bool(value.on_sale) };
}

function mapSummary(value: Raw): T.BootcampSummary {
  const pricing = obj(value.pricing);
  const state = str(value.state);
  return { id: String(value.id ?? ''), slug: str(value.slug), title: str(value.title), thumbnailUrl: mediaUrl(value.thumbnail), fields: list(value.fields).map(mapTerm), pricing: mapPricing(pricing), durationLabel: nullable(value.duration_label), startDate: nullable(value.start_date), startsAt: nullable(value.starts_at), endsAt: nullable(value.ends_at), state: ['open', 'closed', 'full', 'started', 'ended'].includes(state) ? state as T.BootcampSummary['state'] : 'unknown', updatedAt: nullable(value.updated_at) };
}

function strings(value: unknown): string[] { return Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === 'string') : []; }
function mapOpenEnrolment(value: unknown): T.Bootcamp['openEnrolment'] { const startDates = strings(obj(value).start_dates); return startDates.length > 0 ? { startDates, qualifications: strings(obj(value).qualifications) } : null; }
function formId(value: unknown): number | null { const id = numberOrNull(value); return id !== null && Number.isInteger(id) && id > 0 ? id : null; }

function mapBootcamp(value: Raw): T.Bootcamp {
  const registration = obj(value.registration);
  const openOrder = obj(value.open_order);
  const seo = obj(value.seo);
  return { ...mapSummary(value), shortDescription: nullable(value.short_description), description: nullable(value.description), endDate: nullable(value.end_date), startTime: nullable(value.start_time), endTime: nullable(value.end_time), registrationDeadline: nullable(value.registration_deadline), daysLeft: numberOrNull(value.days_left), locations: list(value.locations).map(mapTerm), related: list(value.related).map(mapSummary), metaTitle: nullable(seo.meta_title), metaDescription: nullable(seo.meta_description), registration: value.registration ? { id: String(registration.id ?? ''), status: str(registration.status), pendingReason: registration.pending_reason === 'duplicate' ? 'duplicate' : registration.pending_reason === 'awaiting_seat' ? 'awaiting_seat' : null, orderId: registration.order_id == null ? null : String(registration.order_id) } : null, openOrder: value.open_order ? { id: String(openOrder.id ?? ''), canResumePayment: bool(openOrder.can_resume_payment), canCancel: bool(openOrder.can_cancel) } : null, registrationFormId: formId(value.registration_form_id), openEnrolment: mapOpenEnrolment(value.open_enrolment) };
}

export interface BootcampQuery extends PageQuery { search?: string; date?: string; fields?: string[]; locations?: string[]; }
export function bootcampHref(bootcamp: Pick<T.BootcampSummary, 'id' | 'slug'>): string { return `/bootcamps/${encodeURIComponent(bootcamp.slug || String(bootcamp.id))}`; }
export async function getBootcamps(http: Http, query: BootcampQuery = {}): Promise<T.Page<T.BootcampSummary>> {
  const { page, per_page } = paging(query, 12);
  const body = await http<Raw>('GET', '/bootcamps', { query: { page, per_page, ...(query.search ? { search: query.search } : {}), ...(query.date ? { date: query.date } : {}), ...(query.fields?.length ? { 'field[]': query.fields } : {}), ...(query.locations?.length ? { 'location[]': query.locations } : {}) }, next: { revalidate: 600, tags: ['bootcamps'] } });
  return pageFrom(body, mapSummary, page);
}
export async function getBootcamp(http: Http, slug: string): Promise<T.Bootcamp> { return mapBootcamp(unwrap(await http<Raw>('GET', `/bootcamps/${encodeURIComponent(slug)}`, { next: { revalidate: 3600, tags: ['bootcamps', cacheTag('bootcamp', slug)] } }), `Bootcamp "${slug}"`)); }
export async function getBootcampFresh(http: Http, slug: string): Promise<T.Bootcamp> { return mapBootcamp(unwrap(await http<Raw>('GET', `/bootcamps/${encodeURIComponent(slug)}`, { cache: 'no-store' }), `Bootcamp "${slug}"`)); }
export async function getBootcampFields(http: Http): Promise<T.BootcampTerm[]> { return list(unwrap(await http<Raw>('GET', '/bootcamp-fields', { next: { revalidate: 600, tags: ['bootcamps'] } }), 'Bootcamp fields')).map(mapTerm); }
export async function getBootcampLocations(http: Http): Promise<T.BootcampTerm[]> { return list(unwrap(await http<Raw>('GET', '/bootcamp-locations', { next: { revalidate: 600, tags: ['bootcamps'] } }), 'Bootcamp locations')).map(mapTerm); }
export async function getBootcampField(http: Http, slug: string): Promise<T.BootcampTerm> { return mapTerm(unwrap(await http<Raw>('GET', `/bootcamp-fields/${encodeURIComponent(slug)}`, { next: { revalidate: 600, tags: ['bootcamps', cacheTag('bootcamp-field', slug)] } }), `Bootcamp field "${slug}"`)); }
export async function getBootcampLocation(http: Http, slug: string): Promise<T.BootcampTerm> { return mapTerm(unwrap(await http<Raw>('GET', `/bootcamp-locations/${encodeURIComponent(slug)}`, { next: { revalidate: 600, tags: ['bootcamps', cacheTag('bootcamp-location', slug)] } }), `Bootcamp location "${slug}"`)); }
export async function registerFreeBootcamp(http: Http, slug: string, enrolment?: OpenEnrolmentDetails): Promise<{ id: string; status: string; pendingReason: 'awaiting_seat' | 'duplicate' | null; orderId: string | null }> {
  const body = await http<Raw>('POST', `/bootcamps/${encodeURIComponent(slug)}/register`, enrolment ? { body: { qualification: enrolment.qualification, start_date: enrolment.startDate } } : {});
  const value = unwrap<Raw>(body, 'Bootcamp registration');
  return { id: String(value.id ?? ''), status: str(value.status), pendingReason: value.pending_reason === 'duplicate' ? 'duplicate' : value.pending_reason === 'awaiting_seat' ? 'awaiting_seat' : null, orderId: value.order_id == null ? null : String(value.order_id) };
}
export interface MyBootcampRegistration { id: string; status: string; phase: string; pendingReason: 'awaiting_seat' | 'duplicate' | null; orderId: string | null; snapshot: { title: string | null; startDate: string | null; endDate: string | null; startTime: string | null; endTime: string | null; locations: string[]; enrolmentStartDate: string | null }; bootcamp: T.BootcampSummary | null; }
function mapRegistration(value: Raw): MyBootcampRegistration { const snapshot = obj(value.snapshot); const live = value.bootcamp ? mapSummary(obj(value.bootcamp)) : null; return { id: String(value.id ?? ''), status: str(value.status), phase: str(value.phase), pendingReason: value.pending_reason === 'duplicate' ? 'duplicate' : value.pending_reason === 'awaiting_seat' ? 'awaiting_seat' : null, orderId: value.order_id == null ? null : String(value.order_id), snapshot: { title: nullable(snapshot.title), startDate: nullable(snapshot.start_date), endDate: nullable(snapshot.end_date), startTime: nullable(snapshot.start_time), endTime: nullable(snapshot.end_time), locations: Array.isArray(snapshot.locations) ? snapshot.locations.map(String) : [], enrolmentStartDate: nullable(obj(snapshot.registration).start_date) }, bootcamp: live }; }
export async function getMyBootcamps(http: Http, page = 1): Promise<T.Page<MyBootcampRegistration>> { return pageFrom(await http<Raw>('GET', '/my/bootcamps', { query: { page, per_page: 50 } }), mapRegistration, page); }
export async function getMyBootcamp(http: Http, id: string): Promise<MyBootcampRegistration> { return mapRegistration(unwrap(await http<Raw>('GET', `/my/bootcamps/${encodeURIComponent(id)}`), 'Bootcamp registration')); }
export async function getBootcampRefs(http: Http): Promise<Array<Pick<T.BootcampSummary, 'id' | 'slug' | 'updatedAt'>>> { const refs: Array<Pick<T.BootcampSummary, 'id' | 'slug' | 'updatedAt'>> = []; for (let page = 1; page <= 100; page += 1) { const result = await getBootcamps(http, { cursor: String(page), limit: 100 }); refs.push(...result.data.map(({ id, slug, updatedAt }) => ({ id, slug, updatedAt }))); if (!result.hasMore) break; } return refs; }
