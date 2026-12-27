'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { Spinner } from '@/components/ui';
import { quoteLineForCartItem, type CartQuote } from '@/lib/api';
import type { CartItem } from '@/lib/cart';
import { CouponField } from './CouponField';
import { chargedBreakdown, chargedPrice, isCurrencyConverted, WITHIN_TOTAL_LABEL } from './currencyDisplay';
import { LineThumbnail } from './LineThumbnail';
import { isPurchasable, statusShort } from './quoteStatus';
import { TrustBadges } from './TrustBadges';

export const CHECKOUT_GRID = 'grid grid-cols-1 gap-8 md:grid-cols-[minmax(0,1fr)_320px] md:gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-8';

export function OrderSummaryCard({
  items,
  quote,
  courseIds,
  couponCode,
  onApplyCoupon,
  onRemoveCoupon,
  couponDisabled,
  showCoupon = true,
  showItems = true,
  isPricing = false,
  children,
  status,
}: {
  items: CartItem[];
  quote: CartQuote | null;
  courseIds: CartItem['id'][];
  couponCode: string | null;
  onApplyCoupon: (code: string) => void;
  onRemoveCoupon: () => void;
  couponDisabled?: boolean;
  showCoupon?: boolean;
  showItems?: boolean;
  isPricing?: boolean;
  children?: ReactNode;
  status?: ReactNode;
}) {
  const converted =
    quote !== null && isCurrencyConverted(quote.base.currency, quote.charged.currency);
  const breakdown = quote && converted ? chargedBreakdown(quote) : null;

  return (
    <aside className="flex h-fit min-w-0 flex-col gap-6 rounded-2xl border border-border bg-card p-4 shadow-sm md:sticky md:top-24">
      <h2 className="text-xl font-bold text-section-title">ملخّص الطلب</h2>

      {showItems && (
        <>
      <ul className="flex flex-col gap-4">
        {items.map((item) => {
          const line = quoteLineForCartItem(quote, item);
          const short = statusShort(line);
          const priceOrStatus =
            short ??
            (isPurchasable(line)
              ? line.type === 'bundle'
                ? WITHIN_TOTAL_LABEL
                : quote && converted
                  ? chargedPrice(quote, line.priceMinor)
                  : line.priceFormatted
              : null);
          return (
          <li key={`${item.type}:${item.id}`} className="flex items-center gap-4">
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <Link
                href={`/${item.type === 'bundle' ? 'bundles' : 'courses'}/${item.slug}`}
                className="line-clamp-2 text-base font-extrabold text-brand-500 underline-offset-4 hover:underline"
              >
                {item.title}
              </Link>
              <p className="text-sm font-medium text-muted-foreground">
                {priceOrStatus === null ? (
                  <span key="pending" aria-hidden className="inline-block h-4 w-20 rounded bg-surface-2" />
                ) : (
                  <span key="price">{priceOrStatus}</span>
                )}
              </p>
            </div>
            <LineThumbnail
              src={item.thumbnailUrl}
              alt={item.title}
              className="aspect-square w-[100px] shrink-0 rounded-lg"
            />
          </li>
          );
        })}
      </ul>

      <hr className="border-border" />
        </>
      )}

      {showCoupon && (
        <CouponField
          variant="pill"
          courseIds={courseIds}
          appliedCode={couponCode}
          appliedDiscount={quote?.coupon ? (breakdown ? breakdown.discount : quote.coupon.discountFormatted) : null}
          onApply={onApplyCoupon}
          onRemove={onRemoveCoupon}
          disabled={couponDisabled}
        />
      )}

      {status}

      {(quote || isPricing) && (
        <dl className="flex flex-col gap-4" aria-busy={isPricing || undefined}>
          {quote && (
            <>
              <div className="flex flex-col gap-2">
                <SummaryRow label="المجموع الفرعي:">
                  {breakdown ? breakdown.subtotal : quote.base.subtotalFormatted}
                </SummaryRow>
                {quote.coupon && (
                  <SummaryRow label={`الخصم (${quote.coupon.code}):`} tone="success">
                    − {breakdown ? breakdown.discount : quote.coupon.discountFormatted}
                  </SummaryRow>
                )}
              </div>

              <hr className="border-border" />
            </>
          )}

          <SummaryRow label="السعر الكلي" strong>
            <span className="inline-flex items-center gap-2">
              {isPricing && <Spinner size="sm" />}
              {quote ? (
                <span key="total">{quote.charged.totalFormatted}</span>
              ) : (
                <span key="pricing" className="text-sm font-medium text-muted-foreground">جارٍ التسعير…</span>
              )}
            </span>
          </SummaryRow>
        </dl>
      )}

      {children}

      <TrustBadges />
    </aside>
  );
}

function SummaryRow({
  label,
  strong,
  tone,
  children,
}: {
  label: string;
  strong?: boolean;
  tone?: 'success';
  children: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt
        className={
          strong ? 'text-base font-bold text-section-title' : 'text-base font-medium text-brand-500'
        }
      >
        {label}
      </dt>
      <dd
        className={[
          'text-base whitespace-nowrap',
          strong ? 'font-bold text-section-title' : 'font-medium',
          tone === 'success' ? 'text-success' : strong ? '' : 'text-brand-400',
        ].join(' ')}
      >
        {children}
      </dd>
    </div>
  );
}
