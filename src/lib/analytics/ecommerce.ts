import { quoteLineForCartItem, type CartQuote, type CourseSummary, type PaidOrder } from '@/lib/api';
import { currencyExponent, type Money } from '@/lib/api/money';
import type { CartItem } from '@/lib/cart';
import { analyticsEnabled, claimOnce, pushEvent } from './dataLayer';
import { isFreeOrder, purchasePayload } from './purchase';

export interface AnalyticsItem {
  item_id: string;
  item_name: string;
  price: number;
  currency: string;
  quantity: number;
  item_category?: string;
  item_category2?: 'course' | 'bundle' | 'bootcamp';
}

function major(minor: number, currency: string): number {
  const factor = 10 ** currencyExponent(currency);
  return Number((minor / factor).toFixed(currencyExponent(currency)));
}

function moneyMajor(money: Money): number {
  return major(money.amount, money.currency);
}

export function itemFromCourse(course: CourseSummary): AnalyticsItem {
  return {
    item_id: String(course.id),
    item_name: course.title,
    price: moneyMajor(course.price),
    currency: course.price.currency,
    quantity: 1,
    ...(course.category?.name ? { item_category: course.category.name } : {}),
  };
}

export function itemFromCartLine(
  line: CartItem,
  quote: CartQuote | null,
): AnalyticsItem | null {
  if (!quote) return null;
  const priced = quoteLineForCartItem(quote, line);
  if (!priced || priced.status !== 'purchasable') return null;
  return {
    item_id: String(line.id),
    item_name: priced.title || line.title,
    price: major(priced.priceMinor, quote.base.currency),
    currency: quote.base.currency,
    quantity: 1,
    item_category2: line.type,
  };
}

export function itemsFromCart(lines: CartItem[], quote: CartQuote | null): AnalyticsItem[] {
  return lines
    .map((line) => itemFromCartLine(line, quote))
    .filter((item): item is AnalyticsItem => item !== null);
}

function quoteValue(quote: CartQuote | null): { value: number; currency: string } | null {
  if (!quote) return null;
  return {
    value: major(quote.base.totalMinor, quote.base.currency),
    currency: quote.base.currency,
  };
}

export function trackViewItem(course: CourseSummary): void {
  const item = itemFromCourse(course);
  pushEvent('view_item', {
    ecommerce: { currency: item.currency, value: item.price, items: [item] },
  });
}

export function trackAddToCart(course: CourseSummary): void {
  const item = itemFromCourse(course);
  pushEvent('add_to_cart', {
    ecommerce: { currency: item.currency, value: item.price, items: [item] },
  });
}

export function trackRemoveFromCart(line: CartItem, quote: CartQuote | null): void {
  const item = itemFromCartLine(line, quote);
  if (!item) return;
  pushEvent('remove_from_cart', {
    ecommerce: { currency: item.currency, value: item.price, items: [item] },
  });
}

export function trackViewCart(lines: CartItem[], quote: CartQuote | null): void {
  const value = quoteValue(quote);
  const items = itemsFromCart(lines, quote);
  if (!value || items.length === 0) return;
  pushEvent('view_cart', { ecommerce: { ...value, items } });
}

export function trackBeginCheckout(lines: CartItem[], quote: CartQuote | null): void {
  const value = quoteValue(quote);
  const items = itemsFromCart(lines, quote);
  if (!value || items.length === 0) return;
  pushEvent('begin_checkout', { ecommerce: { ...value, items } });
}

export function trackAddPaymentInfo(lines: CartItem[], quote: CartQuote | null, paymentType: string): void {
  const value = quoteValue(quote);
  const items = itemsFromCart(lines, quote);
  if (!value || items.length === 0) return;
  pushEvent('add_payment_info', { ecommerce: { ...value, payment_type: paymentType, items } });
}

export function trackPurchase(order: PaidOrder): boolean {
  if (!analyticsEnabled()) return false;

  if (!order.grantsAccess) return false;
  if (!order.id) return false;
  if (isFreeOrder(order)) return false;

  if (!claimOnce(`purchase:${order.id}`)) return false;

  pushEvent('purchase', purchasePayload(order, major));
  return true;
}
