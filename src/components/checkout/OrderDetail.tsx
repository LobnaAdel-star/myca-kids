import { ArrowRight, BookMarked, CreditCard } from 'lucide-react';
import Link from 'next/link';
import { formatDate } from '@/components/dashboard';
import { Alert, Button } from '@/components/ui';
import type { Order, OrderItem } from '@/lib/api';
import { CancelOrderButton } from './CancelOrderButton';
import { ContinuePaymentButton } from './ContinuePaymentButton';
import { OrderStatusBadge } from './OrderStatusBadge';
import { WITHIN_TOTAL_LABEL } from './currencyDisplay';

function itemLink(item: OrderItem): { href: string; label: string } | null {
  if (item.bootcampId) return { href: `/profile/bootcamps/${encodeURIComponent(item.bootcampRegistration?.id ?? item.bootcampId)}`, label: 'معسكراتي' };
  if (!item.courseType) return null;
  return item.courseType === 'booklet'
    ? { href: '/profile/booklets', label: 'كتيباتي' }
    : { href: '/profile/courses', label: 'دوراتي' };
}

export function OrderDetail({ order }: { order: Order }) {
  const placedAt = formatDate(order.createdAt);
  const isPending = order.status === 'pending';
  const isPaid = order.isPaid;
  const hasBooklets = order.items.some((item) => item.courseType === 'booklet');
  const hasCourses = order.items.some((item) => item.courseType !== 'booklet' && !item.bootcampId);
  const hasBootcamps = order.items.some((item) => item.bootcampId);

  return (
    <div className="flex flex-col gap-6 text-start">
      <div>
        <Button asChild variant="link" size="sm" className="px-0">
          <Link href="/profile/orders">
            <ArrowRight className="size-4" aria-hidden />
            ارجع إلى طلباتي
          </Link>
        </Button>
      </div>

      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex flex-col gap-1">
          <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-3xl">
            طلب رقم <span dir="ltr" className="break-all">{order.id}</span>
          </h1>
          {placedAt && <p className="text-muted-foreground">{placedAt}</p>}
        </div>
        <OrderStatusBadge status={order.status} />
      </header>

      {isPending && (
        <Alert variant="warning" title="بانتظار الدفع">
          {order.canResumePayment
            ? 'لم يكتمل الدفع بعد. استخدم «متابعة الدفع» للعودة إلى صفحة بوابة الدفع الآمنة.'
            : 'لم يصل تأكيد الدفع بعد. سنفعّل وصولك فور تأكيد بوابة الدفع للعملية.'}
        </Alert>
      )}

      <section
        aria-label="محتويات الطلب"
        className="flex min-w-0 flex-col gap-4 rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5"
      >
        <h2 className="text-base font-bold text-foreground">
          {hasBootcamps ? 'الدورات والمعسكرات' : hasBooklets ? (hasCourses ? 'الدورات والكتيبات' : 'الكتيبات') : 'الدورات'}
        </h2>
        <ul className="flex flex-col divide-y divide-border">
          {order.items.map((item, index) => {
            const link = isPaid ? itemLink(item) : null;
            return (
              <li
                key={`${item.courseId}-${index}`}
                className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4"
              >
                <span className="flex min-w-0 flex-col gap-0.5">
                  {item.bundle && (index === 0 || order.items[index - 1]?.bundle?.id !== item.bundle.id) && <span className="text-xs font-bold text-muted-foreground">باقة: {item.bundle.title}</span>}
                  <span className="text-sm font-medium text-foreground">{item.title}</span>
                  {item.snapshot && <span className="text-xs text-muted-foreground">{item.snapshot.startDate ?? 'الموعد غير محدد'}{item.snapshot.locations?.length ? ` · ${item.snapshot.locations.join('، ')}` : ''}{item.bootcampRegistration ? ` · ${item.bootcampRegistration.status}` : ''}</span>}
                  {link && (
                    <Link href={link.href} className="text-xs font-semibold text-primary hover:underline">
                      {link.label}
                    </Link>
                  )}
                </span>
                <span className="shrink-0 text-sm font-semibold text-brand-600">
                  {order.isConverted ? WITHIN_TOTAL_LABEL : item.priceFormatted}
                </span>
              </li>
            );
          })}
        </ul>

        <div className="flex items-baseline justify-between gap-4 border-t border-border pt-4">
          <span className="text-base font-bold text-brand-600">الإجمالي للدفع</span>
          <span className="text-lg font-bold text-brand-600">{order.totalFormatted}</span>
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-3">
        {isPaid && hasCourses && (
          <Button asChild>
            <Link href="/profile/courses">
              <CreditCard className="size-4" aria-hidden />
              اذهب إلى دوراتي
            </Link>
          </Button>
        )}
        {isPaid && hasBooklets && (
          <Button asChild variant={hasCourses ? 'outline' : 'primary'}>
            <Link href="/profile/booklets">
              <BookMarked className="size-4" aria-hidden />
              اذهب إلى كتيباتي
            </Link>
          </Button>
        )}
        {isPending && order.canResumePayment && <ContinuePaymentButton orderId={order.id} />}
        {order.canCancelOrder && <CancelOrderButton orderId={order.id} />}
      </div>
    </div>
  );
}
