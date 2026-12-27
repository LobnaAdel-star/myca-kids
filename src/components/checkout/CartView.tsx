'use client';

import { ArrowLeft, RotateCw, ShoppingCart } from 'lucide-react';
import Link from 'next/link';
import { Alert, Button, EmptyState, Spinner } from '@/components/ui';
import { trackRemoveFromCart, trackViewCart, useTrackOnce } from '@/lib/analytics';
import { checkoutErrorMessage, quoteLineForCartItem } from '@/lib/api';
import { useCart } from '@/lib/cart';
import { useCurrency } from '@/lib/currency';
import { AcceptedPayments } from './AcceptedPayments';
import { CartLineItem } from './CartLineItem';
import { chargedPrice, isCurrencyConverted } from './currencyDisplay';
import { CHECKOUT_GRID, OrderSummaryCard } from './OrderSummaryCard';
import { TabbyCartPromo } from './TabbySnippet';
import { useCartPreview } from './usePayments';

export function CartView() {
  const cart = useCart();

  const courseIds = cart.items.filter((item) => item.type === 'course').map((item) => item.id);
  const display = useCurrency();
  const preview = useCartPreview(cart.items, cart.couponCode, {
    currency: display.isConverted ? display.code : null,
    enabled: cart.isHydrated,
  });
  const quote = preview.data ?? null;
  const isPricing = preview.isFetching;
  const converted = quote !== null && isCurrencyConverted(quote.base.currency, quote.charged.currency);

  const viewSignature = quote
    ? `${cart.items.map((item) => `${item.type}:${item.id}`).sort().join(',')}|${cart.couponCode ?? ''}|${quote.base.totalMinor}`
    : null;
  useTrackOnce(viewSignature, () => trackViewCart(cart.items, quote));

  if (!cart.isHydrated) {
    return (
      <div className="flex flex-1 items-center justify-center py-20">
        <Spinner />
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <EmptyState
        icon={<ShoppingCart className="size-8" aria-hidden />}
        title="سلّتك فارغة"
        description="تصفّح الدورات وأضف ما يناسبك إلى السلّة."
        action={
          <Button asChild>
            <Link href="/courses">تصفّح الدورات</Link>
          </Button>
        }
      />
    );
  }

  return (
    <div className={CHECKOUT_GRID}>
      <section className="flex min-w-0 flex-col divide-y divide-border">
        {cart.items.map((item) => {
          const line = quoteLineForCartItem(quote, item);
          return (
            <CartLineItem
              key={`${item.type}:${item.id}`}
              item={item}
              line={line}
              converted={converted}
              convertedPrice={quote && line && converted ? chargedPrice(quote, line.priceMinor) : null}
              onRemove={() => trackRemoveFromCart(item, quote)}
            />
          );
        })}
      </section>

      <OrderSummaryCard
        items={cart.items}
        quote={quote}
        courseIds={courseIds}
        couponCode={cart.couponCode}
        onApplyCoupon={(code) => cart.setCoupon(code)}
        onRemoveCoupon={() => cart.setCoupon(null)}
        couponDisabled={false}
        showCoupon
        showItems={false}
        isPricing={isPricing}
        status={
          preview.isError ? (
            <Alert variant="danger" title="تعذّر تسعير السلّة">
              <span className="flex flex-col items-start gap-2">
                <span>{checkoutErrorMessage(preview.error)}</span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isPricing}
                  onClick={() => void preview.refetch()}
                >
                  <RotateCw className="size-4" aria-hidden />
                  أعد المحاولة
                </Button>
              </span>
            </Alert>
          ) : quote?.charged.currencySubstituted ? (
            <Alert variant="warning" title="سيتم الخصم بعملة مختلفة">
              طلبت الدفع بعملة {quote.charged.requestedCurrency}، وسيتم خصم{' '}
              {quote.charged.totalFormatted} لأن وسيلة الدفع لا تدعم تلك العملة.
            </Alert>
          ) : null
        }
      >
        <div className="flex flex-col gap-2">
          <TabbyCartPromo quote={quote} />
          <Button asChild block size="lg" className="rounded-full" disabled={!quote}>
            <Link href="/checkout">
              متابعة الدفع
              <ArrowLeft className="size-4" aria-hidden />
            </Link>
          </Button>

          <Button asChild variant="ghost" block>
            <Link href="/courses">متابعة التصفّح</Link>
          </Button>

          <AcceptedPayments className="justify-center pt-1" />
        </div>
      </OrderSummaryCard>
    </div>
  );
}
