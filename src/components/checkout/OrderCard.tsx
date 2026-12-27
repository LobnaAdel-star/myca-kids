import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { formatDate } from '@/components/dashboard';
import { Button } from '@/components/ui';
import type { Order } from '@/lib/api';
import { ContinuePaymentButton } from './ContinuePaymentButton';
import { OrderStatusBadge } from './OrderStatusBadge';

export function OrderCard({ order }: { order: Order }) {
  const placedAt = formatDate(order.createdAt);
  const titles = order.items.map((item) => item.title);

  return (
    <article className="flex min-w-0 flex-col gap-4 rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex flex-col gap-1">
          <h2 className="text-base font-bold text-foreground">
            طلب رقم <span dir="ltr" className="break-all">{order.id}</span>
          </h2>
          {placedAt && <p className="text-sm text-muted-foreground">{placedAt}</p>}
        </div>
        <OrderStatusBadge status={order.status} />
      </header>

      {titles.length > 0 && (
        <ul className="flex flex-col gap-1 text-sm text-muted-foreground">
          {titles.map((title, index) => (
            <li key={`${order.id}-${index}`} className="line-clamp-1">
              {title}
            </li>
          ))}
        </ul>
      )}

      <footer className="flex flex-col items-stretch gap-3 border-t border-border pt-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <p className="text-base font-bold text-brand-600">{order.totalFormatted}</p>
        <div className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-start">
          {order.status === 'pending' && order.canResumePayment && (
            <ContinuePaymentButton orderId={order.id} className="w-full sm:w-auto" />
          )}
          <Button asChild variant="outline" size="sm" className="w-full sm:w-auto">
            <Link href={`/profile/orders/${encodeURIComponent(order.id)}`}>
              اعرض التفاصيل
              <ArrowLeft className="size-4" aria-hidden />
            </Link>
          </Button>
        </div>
      </footer>
    </article>
  );
}
