import { registrationBody } from '../cart/registration';
import type { BootcampRegistrationDetails } from '../cart/types';
import type { Http } from './http';
import { ApiError } from './problem';
import { orderStatus } from './order-status';
import { TABBY_COPY, type TabbyRejectionCode } from './tabbyCopy';
import type { ID, OrderStatus } from './types';

type Raw = Record<string, unknown>;

function obj(value: unknown): Raw {
  return value && typeof value === 'object' ? (value as Raw) : {};
}

function str(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function int(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function bool(value: unknown): boolean {
  return value === true;
}

function orNull(value: unknown): string | null {
  return typeof value === 'string' && value !== '' ? value : null;
}

function list(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function data(body: unknown): Raw {
  return obj(obj(body).data);
}

export type GatewayName = 'null' | 'stripe' | 'paypal' | 'tap' | 'tabby' | 'tabbyae';
export type CheckoutProvider = GatewayName | 'complimentary';

export type CheckoutErrorCode =
  | 'cart_empty'
  | 'cart_too_large'
  | 'course_unavailable'
  | 'course_free'
  | 'already_enrolled'
  | 'included_with_course'
  | 'order_free'
  | 'coupon_invalid'
  | 'coupon_expired'
  | 'coupon_not_started'
  | 'coupon_exhausted'
  | 'coupon_not_applicable'
  | 'currency_unavailable'
  | 'currency_unsupported_by_gateway'
  | 'gateway_unknown'
  | 'gateway_disabled'
  | 'gateway_unconfigured'
  | 'gateway_rejected'
  | 'gateway_unreachable'
  | 'payment_method_required'
  | 'payment_token_required'
  | 'phone_required'
  | 'bootcamp_unavailable'
  | 'registration_unavailable'
  | 'already_registered'
  | 'privacy_consent_required'
  | 'registration_details_required'
  | 'tabby_address_required'
  | TabbyRejectionCode
  | 'payment_not_paid'
  | 'payment_not_resumable'
  | 'coupon_unavailable'
  | 'idempotency_key_reused'
  | 'checkout_in_progress'
  | 'checkout_failed';

export interface PaymentMethod {
  name: GatewayName;
  label: string;
  mode: 'test' | 'live';
  supportsRefund: boolean;
  currencies: string[];
  config: Raw;
  requiresCardEntry: boolean;
  description: string | null;
}

export interface PaymentMethodList {
  mode: 'test' | 'live';
  baseCurrency: string;
  fallbackCurrency: string;
  gateways: PaymentMethod[];
}

export interface DisplayCurrency {
  code: string;
  name: string;
  symbol: string;
  exponent: number;
  isBase: boolean;
  rate: number;
}

export interface DisplayCurrencyList {
  baseCurrency: string;
  fallbackCurrency: string;
  currencies: DisplayCurrency[];
  note: string | null;
}

export type QuoteItemStatus =
  | 'purchasable'
  | 'already_owned'
  | 'unavailable'
  | 'free'
  | 'included_with_course'
  | 'in_bundle'
  | 'overlaps'
  | 'bootcamp_unavailable'
  | 'already_registered'
  | 'closed'
  | 'full'
  | 'started'
  | 'ended'
  | 'unknown';

const QUOTE_ITEM_STATUSES: ReadonlySet<string> = new Set([
  'purchasable',
  'already_owned',
  'unavailable',
  'free',
  'included_with_course',
  'in_bundle',
  'overlaps',
  'bootcamp_unavailable',
  'already_registered',
  'closed',
  'full',
  'started',
  'ended',
]);

export interface QuoteItem {
  type: 'course' | 'bundle' | 'bootcamp';
  id: ID;
  courseId: ID | null;
  bundleId: ID | null;
  title: string;
  slug: string | null;
  thumbnail: string | null;
  status: QuoteItemStatus;
  priceMinor: number;
  priceFormatted: string;
  bundle: { id: ID; title: string; slug: string | null } | null;
  snapshot?: { startDate: string | null; endDate: string | null; locations: string[] } | null;
}

export interface BundleQuote {
  id: ID;
  title: string;
  slug: string | null;
  priceMinor: number | null;
  status: 'priced' | 'already_owned' | 'free' | 'overlaps' | 'unavailable';
  skippedCourseIds: ID[];
  includedBookletIds: ID[];
}

export function quoteLineForCartItem(
  quote: CartQuote | null,
  item: { type: 'course' | 'bundle' | 'bootcamp'; id: ID },
): QuoteItem | undefined {
  if (!quote) return undefined;
  if (item.type === 'course') return quote.items.find((line) => line.type === 'course' && String(line.id) === String(item.id));
  if (item.type === 'bootcamp') return quote.items.find((line) => line.type === 'bootcamp' && String(line.id) === String(item.id));
  const bundle = quote.bundles.find((line) => String(line.id) === String(item.id));
  if (!bundle) return undefined;
  const status: QuoteItemStatus = bundle.status === 'priced' ? 'purchasable' : bundle.status === 'already_owned' ? 'already_owned' : bundle.status === 'free' ? 'free' : bundle.status === 'overlaps' ? 'overlaps' : 'unavailable';
  return { type: 'bundle', id: bundle.id, courseId: null, bundleId: bundle.id, title: bundle.title, slug: bundle.slug, thumbnail: null, status, priceMinor: bundle.priceMinor ?? 0, priceFormatted: '', bundle: null };
}

export interface CartQuote {
  base: {
    currency: string;
    exponent: number;
    subtotalMinor: number;
    subtotalFormatted: string;
    discountMinor: number;
    totalMinor: number;
    totalFormatted: string;
  };
  charged: {
    currency: string;
    exponent: number;
    totalMinor: number;
    totalFormatted: string;
    exchangeRate: number;
    isConverted: boolean;
    requestedCurrency: string | null;
    currencySubstituted: boolean;
  };
  coupon: {
    code: string;
    discountMinor: number;
    discountFormatted: string;
    currency: string;
  } | null;
  purchasableCount: number;
  items: QuoteItem[];
  bundles: BundleQuote[];
}

export interface CheckoutSession {
  provider: CheckoutProvider;
  mode: 'client_sdk' | 'redirect' | 'none';
  paymentRequired: boolean;
  environment: 'test' | 'live';
  orderId: ID;
  paymentId: ID | null;
  amountMinor: number;
  currency: string;
  amountFormatted: string;
  publishableKey: string | null;
  clientSecret: string | null;
  token: string | null;
  redirectUrl: string | null;
  expiresAt: string | null;
  sdk: Raw;
  extra: Raw;
  quote: CartQuote | null;
}

export interface CouponCheck {
  code: string;
  isValid: boolean;
  discountMinor: number;
  discountFormatted: string;
  currency: string;
  expiresAt: string | null;
  remainingUses: number | null;
  note: string | null;
}

export interface PaidOrderItem {
  id: ID;
  courseId: ID | null;
  bundleId: ID | null;
  bootcampId?: ID | null;
  bootcampRegistration?: { id: ID; status: string; pendingReason: string | null } | null;
  snapshot?: { startDate: string | null; endDate: string | null; startTime: string | null; endTime: string | null; locations: string[]; enrolmentStartDate: string | null } | null;
  title: string;
  slug: string | null;
  thumbnailUrl: string | null;
  basePriceMinor: number;
  baseCurrency: string;
  basePriceFormatted: string;
  quantity: number;
}

export interface PaidOrder {
  id: ID;
  status: OrderStatus;
  isPaid: boolean;
  grantsAccess: boolean;
  gateway: string | null;
  paymentMethodTitle: string | null;
  orderKey: string | null;
  placedAt: string | null;
  paidAt: string | null;
  totalFormatted: string;
  currency: string;
  totalMinor: number;
  totalExponent: number;
  baseCurrency: string | null;
  baseTotalMinor: number;
  collectedLive: boolean;
  items: PaidOrderItem[];
}

function mapGateway(raw: unknown): PaymentMethod {
  const r = obj(raw);
  const config = obj(r.config);
  return {
    name: (str(r.name, 'null') as GatewayName) ?? 'null',
    label: str(r.label, str(r.name)),
    mode: str(r.mode) === 'live' ? 'live' : 'test',
    supportsRefund: bool(r.supports_refund),
    currencies: list(r.currencies).map((c) => str(c)).filter(Boolean),
    config,
    requiresCardEntry: bool(config.requires_card_entry),
    description: orNull(config.description),
  };
}

export function mapPaymentMethodList(raw: unknown): PaymentMethodList {
  const r = obj(raw);
  return {
    mode: str(r.mode) === 'live' ? 'live' : 'test',
    baseCurrency: str(r.base_currency, 'USD'),
    fallbackCurrency: str(r.fallback_currency, str(r.base_currency, 'USD')),
    gateways: list(r.gateways).map(mapGateway),
  };
}

function mapQuote(raw: unknown): CartQuote {
  const r = obj(raw);
  const base = obj(r.base);
  const charged = obj(r.charged);
  const coupon = r.coupon ? obj(r.coupon) : null;
  return {
    base: {
      currency: str(base.currency, 'USD'),
      exponent: int(base.exponent, 2),
      subtotalMinor: int(base.subtotal_minor),
      subtotalFormatted: str(base.subtotal_formatted),
      discountMinor: int(base.discount_minor),
      totalMinor: int(base.total_minor),
      totalFormatted: str(base.total_formatted),
    },
    charged: {
      currency: str(charged.currency, str(base.currency, 'USD')),
      exponent: int(charged.exponent, 2),
      totalMinor: int(charged.total_minor),
      totalFormatted: str(charged.total_formatted, str(base.total_formatted)),
      exchangeRate: int(charged.exchange_rate, 1),
      isConverted: bool(charged.is_converted),
      requestedCurrency: orNull(charged.requested_currency),
      currencySubstituted: bool(charged.currency_substituted),
    },
    coupon: coupon
      ? {
          code: str(coupon.code),
          discountMinor: int(coupon.discount_minor),
          discountFormatted: str(coupon.discount_formatted),
          currency: str(coupon.currency, str(base.currency, 'USD')),
        }
      : null,
    purchasableCount: int(r.purchasable_count),
    items: list(r.items).map((i) => {
      const item = obj(i);
      const status = str(item.status);
      const type = str(item.type) === 'bundle' ? 'bundle' : str(item.type) === 'bootcamp' ? 'bootcamp' : 'course';
      const id = String(item.id ?? (type === 'bundle' ? item.bundle_id : item.course_id) ?? '');
      const bundle = obj(item.bundle);
      const snapshot = item.snapshot && typeof item.snapshot === 'object' ? obj(item.snapshot) : null;
      return {
        type,
        id,
        courseId: item.course_id == null ? null : String(item.course_id),
        bundleId: item.bundle_id == null ? (obj(item.bundle).id == null ? null : String(obj(item.bundle).id)) : String(item.bundle_id),
        title: str(item.title),
        slug: orNull(item.slug),
        thumbnail: orNull(item.thumbnail),
        status: (QUOTE_ITEM_STATUSES.has(status) ? status : 'unknown') as QuoteItemStatus,
        priceMinor: int(item.base_price_minor),
        priceFormatted: str(item.base_price_formatted),
        bundle: bundle.id == null ? null : { id: String(bundle.id), title: str(bundle.title), slug: orNull(bundle.slug) },
        snapshot: snapshot ? { startDate: orNull(snapshot.start_date), endDate: orNull(snapshot.end_date), locations: Array.isArray(snapshot.locations) ? snapshot.locations.map(String) : [] } : null,
      };
    }),
    bundles: list(r.bundles).map((bundle) => {
      const value = obj(bundle);
      const status = str(value.status);
      return {
        id: String(value.id ?? ''), title: str(value.title), slug: orNull(value.slug),
        priceMinor: value.price_minor == null ? null : int(value.price_minor),
        status: (['priced', 'already_owned', 'free', 'overlaps', 'unavailable'].includes(status) ? status : 'unavailable') as BundleQuote['status'],
        skippedCourseIds: list(value.skipped_course_ids).map(String),
        includedBookletIds: list(value.included_booklet_ids).map(String),
      };
    }),
  };
}

function mapSession(raw: unknown): CheckoutSession {
  const r = obj(raw);
  const mode = str(r.mode, 'none');
  return {
    provider: str(r.provider, 'null') as CheckoutProvider,
    mode: mode === 'redirect' || mode === 'client_sdk' ? mode : 'none',
    paymentRequired: r.payment_required !== false,
    environment: str(r.environment) === 'live' ? 'live' : 'test',
    orderId: String(r.order_id ?? ''),
    paymentId: r.payment_id == null ? null : String(r.payment_id),
    amountMinor: int(r.amount_minor),
    currency: str(r.currency, 'USD'),
    amountFormatted: str(r.amount_formatted),
    publishableKey: orNull(r.publishable_key),
    clientSecret: orNull(r.client_secret),
    token: orNull(r.token),
    redirectUrl: orNull(r.redirect_url),
    expiresAt: orNull(r.expires_at),
    sdk: obj(r.sdk),
    extra: obj(r.extra),
    quote: r.quote ? mapQuote(r.quote) : null,
  };
}

export function mapPaidOrder(raw: unknown): PaidOrder {
  const r = obj(raw);
  const charged = obj(r.charged);
  const base = obj(r.base);
  const chargedCurrency = str(charged.currency, str(r.currency, 'USD'));
  const exponent = int(charged.exponent, 2);
  const baseCurrency = str(base.currency, chargedCurrency);
  const baseExponent = int(base.exponent, exponent);
  const toChargedMinor = (value: unknown): number =>
    typeof value === 'number' && Number.isFinite(value)
      ? Math.round(value * 10 ** exponent)
      : 0;
  const toBaseMinor = (value: unknown): number =>
    typeof value === 'number' && Number.isFinite(value)
      ? Math.round(value * 10 ** baseExponent)
      : 0;
  return {
    id: String(r.id ?? ''),
    status: orderStatus(r.status),
    isPaid: bool(r.is_paid),
    grantsAccess: bool(r.grants_access),
    gateway: orNull(r.gateway) ?? orNull(r.payment_method),
    paymentMethodTitle: orNull(r.payment_method_title),
    orderKey: orNull(r.order_key),
    placedAt: orNull(r.placed_at),
    paidAt: orNull(r.paid_at),
    totalFormatted:
      str(charged.total_formatted) || str(base.total_formatted) || str(r.currency, ''),
    currency: chargedCurrency,
    totalMinor:
      charged.total_minor == null ? toChargedMinor(r.total) : int(charged.total_minor),
    totalExponent: exponent,
    baseCurrency: orNull(base.currency),
    baseTotalMinor: int(base.total_minor),
    collectedLive: list(r.payments).some((p) => bool(obj(p).is_paid) && str(obj(p).mode) === 'live'),
    items: list(r.items).map((i) => {
      const item = obj(i);
      const course = obj(item.course);
      const itemBase = obj(item.base);
      const itemCurrency = str(itemBase.currency, str(item.base_currency, baseCurrency));
      const itemMinor = itemBase.price_minor ?? item.base_price_minor;
      return {
        id: String(item.id ?? ''),
        courseId: item.course_id == null ? null : String(item.course_id),
        bundleId: item.bundle_id == null ? null : String(item.bundle_id),
        bootcampId: item.bootcamp_id == null ? null : String(item.bootcamp_id),
        bootcampRegistration: item.bootcamp_registration ? { id: String(obj(item.bootcamp_registration).id ?? ''), status: str(obj(item.bootcamp_registration).status), pendingReason: orNull(obj(item.bootcamp_registration).pending_reason) } : null,
        snapshot: item.snapshot && typeof item.snapshot === 'object' ? { startDate: orNull(obj(item.snapshot).start_date), endDate: orNull(obj(item.snapshot).end_date), startTime: orNull(obj(item.snapshot).start_time), endTime: orNull(obj(item.snapshot).end_time), locations: Array.isArray(obj(item.snapshot).locations) ? (obj(item.snapshot).locations as unknown[]).map(String) : [], enrolmentStartDate: orNull(obj(obj(item.snapshot).registration).start_date) } : null,
        title: str(item.title, str(course.title)),
        slug: orNull(course.slug),
        thumbnailUrl: orNull(course.thumbnail),
        basePriceMinor: itemMinor == null ? toBaseMinor(item.price) : int(itemMinor),
        baseCurrency: itemCurrency,
        basePriceFormatted: str(
          itemBase.price_formatted,
          str(item.base_price_formatted),
        ),
        quantity: Math.max(1, int(item.quantity, 1)),
      };
    }),
  };
}

export interface CartRequest {
  courseIds: ID[];
  bundleIds?: ID[];
  bootcampIds?: ID[];
  registrationLinks?: string[];
  gateway?: GatewayName | null;
  couponCode?: string | null;
  currency?: string | null;
  address?: string | null;
  city?: string | null;
  postalCode?: string | null;
  phone?: string | null;
}

function cartBody(input: CartRequest): Raw {
  return {
    course_ids: input.courseIds
      .map((value) => Number(value))
      .filter((value) => Number.isInteger(value) && value > 0),
    ...((input.bundleIds ?? []).length
      ? { bundle_ids: input.bundleIds!.map(Number).filter((value) => Number.isInteger(value) && value > 0) }
      : {}),
    ...((input.bootcampIds ?? []).length
      ? { bootcamp_ids: input.bootcampIds!.map(Number).filter((value) => Number.isInteger(value) && value > 0) }
      : {}),
    ...((input.registrationLinks ?? []).length
      ? { registration_links: input.registrationLinks!.filter((value) => value.length <= 2048) }
      : {}),
    ...(input.gateway ? { gateway: input.gateway } : {}),
    ...(input.couponCode ? { coupon_code: input.couponCode } : {}),
    ...(input.currency ? { currency: input.currency } : {}),
  };
}

export async function getPaymentGateways(http: Http): Promise<PaymentMethodList> {
  return mapPaymentMethodList(data(await http<Raw>('GET', '/payments/gateways')));
}

export async function getDisplayCurrencies(http: Http): Promise<DisplayCurrencyList> {
  const r = data(await http<Raw>('GET', '/currencies'));
  return {
    baseCurrency: str(r.base_currency, 'USD'),
    fallbackCurrency: str(r.fallback_currency, str(r.base_currency, 'USD')),
    currencies: list(r.currencies).map((c) => {
      const cur = obj(c);
      return {
        code: str(cur.code),
        name: str(cur.name, str(cur.code)),
        symbol: str(cur.symbol),
        exponent: int(cur.exponent, 2),
        isBase: bool(cur.is_base),
        rate: Number.isFinite(Number(cur.rate)) && Number(cur.rate) > 0 ? Number(cur.rate) : 1,
      };
    }),
    note: orNull(r.note),
  };
}

export async function previewCart(http: Http, input: CartRequest): Promise<CartQuote> {
  return mapQuote(data(await http<Raw>('POST', '/checkout/preview', { body: cartBody(input) })));
}

export interface TabbyEligibility {
  eligible: boolean;
  code: string | null;
}

export async function checkTabbyEligibility(
  http: Http,
  input: Pick<CartRequest, 'courseIds' | 'bundleIds' | 'bootcampIds' | 'couponCode' | 'currency' | 'gateway' | 'phone'>,
): Promise<TabbyEligibility> {
  const body = { ...cartBody(input), ...(input.phone ? { phone: input.phone } : {}) };
  const r = data(await http<Raw>('POST', '/checkout/tabby-eligibility', { body }));
  return { eligible: bool(r.eligible), code: orNull(r.code) };
}

export async function createCheckout(
  http: Http,
  input: CartRequest & {
    paymentToken?: string | null;
    attribution?: Readonly<Record<string, string>> | null;
    lastTouchAttribution?: Readonly<Record<string, string>> | null;
    registration?: BootcampRegistrationDetails | null;
    registrationLinks?: string[];
    locale?: 'ar' | 'en' | null;
  },
  idempotencyKey?: string,
): Promise<CheckoutSession> {
  const body = {
    ...cartBody(input),
    ...(input.locale ? { locale: input.locale } : {}),
    ...(input.paymentToken ? { payment_token: input.paymentToken } : {}),
    ...(input.attribution ? { attribution: input.attribution } : {}),
    ...(input.lastTouchAttribution ? { last_touch_attribution: input.lastTouchAttribution } : {}),
    ...(input.address !== undefined ? { address: input.address } : {}),
    ...(input.city !== undefined ? { city: input.city } : {}),
    ...(input.postalCode !== undefined ? { postal_code: input.postalCode } : {}),
    ...(input.phone ? { phone: input.phone } : {}),
    ...(input.registration ? { registration: registrationBody(input.registration) } : {}),
  };
  const raw = await http<Raw>('POST', '/checkout', {
    body,
    ...(idempotencyKey ? { headers: { 'Idempotency-Key': idempotencyKey } } : {}),
  });
  return mapSession(data(raw));
}

export async function resumeOrderPayment(http: Http, orderId: ID): Promise<CheckoutSession> {
  const raw = await http<Raw>(
    'POST',
    `/my/orders/${encodeURIComponent(String(orderId))}/resume`,
  );
  return mapSession(data(raw));
}

export async function capturePayPalOrder(http: Http, orderId: ID): Promise<void> {
  await http<Raw>(
    'POST',
    `/my/orders/${encodeURIComponent(String(orderId))}/paypal/capture`,
  );
}

export async function checkCoupon(
  http: Http,
  code: string,
  courseIds: ID[],
): Promise<CouponCheck> {
  const raw = await http<Raw>('POST', '/coupons/validate', {
    body: {
      code,
      course_ids: courseIds
        .map((value) => Number(value))
        .filter((value) => Number.isInteger(value) && value > 0),
    },
  });
  const r = data(raw);
  return {
    code: str(r.code, code),
    isValid: bool(r.is_valid),
    discountMinor: int(r.discount_minor),
    discountFormatted: str(r.discount_formatted),
    currency: str(r.currency, 'USD'),
    expiresAt: orNull(r.expires_at),
    remainingUses: typeof r.remaining_uses === 'number' ? r.remaining_uses : null,
    note: orNull(r.note),
  };
}

export async function getPaidOrder(http: Http, orderId: ID): Promise<PaidOrder> {
  const raw = await http<Raw>('GET', `/my/orders/${encodeURIComponent(String(orderId))}`);
  return mapPaidOrder(data(raw));
}

export async function refreshPaidOrder(http: Http, orderId: ID): Promise<PaidOrder> {
  const raw = await http<Raw>(
    'POST',
    `/my/orders/${encodeURIComponent(String(orderId))}/refresh`,
  );
  return mapPaidOrder(data(raw));
}

const CODE_MESSAGES: Record<string, string> = {
  cart_empty: 'سلّتك فارغة.',
  cart_too_large: 'عدد الدورات في السلّة أكبر من المسموح به.',
  course_unavailable: 'إحدى الدورات لم تعد متاحة للشراء.',
  course_free: 'هذه الدورة مجانية — سجّل فيها مباشرة من صفحتها.',
  already_enrolled: 'أنت مسجّل بالفعل في إحدى دورات السلّة.',
  included_with_course: 'أحد الكتيبات في السلّة مشمول مجانًا مع دورة في السلّة نفسها. أزِله ثم أعد المحاولة.',
  order_free: 'إجمالي الطلب صفر، فلا حاجة للدفع.',
  coupon_invalid: 'كود الخصم غير صالح لهذه السلّة أو انتهت صلاحيته.',
  coupon_expired: 'انتهت صلاحية كود الخصم.',
  coupon_not_started: 'كود الخصم لم يبدأ العمل به بعد.',
  coupon_exhausted: 'استُهلك كود الخصم بالكامل.',
  coupon_not_applicable: 'كود الخصم لا ينطبق على دورات هذه السلّة.',
  currency_unavailable: 'العملة المطلوبة غير متاحة حالياً.',
  currency_unsupported_by_gateway: 'وسيلة الدفع المختارة لا تدعم هذه العملة.',
  gateway_unknown: 'وسيلة الدفع المختارة غير معروفة.',
  gateway_disabled: 'وسيلة الدفع هذه غير مفعّلة حالياً.',
  gateway_unconfigured: 'وسيلة الدفع هذه غير مكتملة الإعداد.',
  gateway_rejected: 'رفضت بوّابة الدفع العملية. لم يتم خصم أي مبلغ.',
  gateway_unreachable: 'تعذّر الوصول إلى بوّابة الدفع. لم يتم خصم أي مبلغ.',
  payment_method_required: 'اختر وسيلة دفع لإتمام هذا الطلب.',
  payment_token_required: 'أدخل بيانات البطاقة أولاً.',
  phone_required: 'أضف رقم هاتف إلى ملفك الشخصي قبل إتمام الدفع.',
  bootcamp_unavailable: 'هذا المعسكر لم يعد متاحًا للتسجيل. لم يتم خصم أي مبلغ.',
  registration_unavailable: 'التسجيل في هذا المعسكر غير متاح حاليًا أو اكتمل العدد. لم يتم خصم أي مبلغ.',
  already_registered: 'لديك تسجيل في هذا المعسكر بالفعل. راجع معسكراتي من ملفك الشخصي.',
  privacy_consent_required: 'أكمل نموذج التسجيل ووافق على سياسة الخصوصية قبل الدفع.',
  registration_link_invalid: 'انتهت صلاحية بيانات التسجيل لهذا الطلب. حدّث الصفحة وسجّل بياناتك من جديد ثم أعد المحاولة. لم يتم خصم أي مبلغ.',
  registration_details_required: 'اختر المؤهل وموعد البداية من صفحة المعسكر ثم أعد المحاولة.',
  tabby_address_required: 'أكمل العنوان والمدينة والرمز البريدي للدفع عبر تابي.',
  ...TABBY_COPY.ar.rejections,
  payment_not_paid: 'لم يكتمل الدفع بعد.',
  payment_not_resumable:
    'انتهت إمكانية متابعة محاولة الدفع هذه. ارجع إلى الدورات وابدأ طلباً جديداً.',
  coupon_unavailable: 'لم يعد كود الخصم متاحاً. راجع السلّة ثم أعد المحاولة.',
  idempotency_key_reused: 'تغيّرت تفاصيل الطلب. اضغط «ادفع» مرة أخرى للمتابعة.',
  checkout_in_progress: 'جارٍ تجهيز طلبك. انتظر لحظة ثم تحقّق من حالته.',
  checkout_failed: 'تعذّر بدء طلب جديد بعد محاولة دفع لم تكتمل. حدّث الصفحة ثم أعد المحاولة.',
};

export function checkoutErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    const byCode = CODE_MESSAGES[error.code];
    if (byCode) return byCode;
    if (error.status === 401) return 'انتهت جلستك. سجّل الدخول ثم أعد المحاولة.';
    if (error.status === 409) return 'استُهلك كود الخصم أثناء إتمام الطلب. أزِله وأعد المحاولة.';
    if (error.status === 429) return 'محاولات كثيرة خلال وقت قصير. انتظر قليلاً ثم أعد المحاولة.';
    if (error.status === 502) return 'تعذّر الوصول إلى بوّابة الدفع. لم يتم خصم أي مبلغ.';
    if (error.status === 503) return 'الدفع الإلكتروني غير متاح حالياً.';
    return error.userMessage;
  }
  return 'حدث خطأ غير متوقّع. أعد المحاولة.';
}

export function checkoutErrorCode(error: unknown): CheckoutErrorCode | null {
  if (error instanceof ApiError && error.code in CODE_MESSAGES) {
    return error.code as CheckoutErrorCode;
  }
  return null;
}
