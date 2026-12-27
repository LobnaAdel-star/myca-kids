import { Check, Layers, X } from 'lucide-react';
import Link from 'next/link';
import { Badge, Button, EmptyState } from '@/components/ui';
import { Price } from '@/lib/currency';
import type { Plan, Subscription } from '@/lib/api';
import { formatDate } from './utils';

const STATUS_LABEL: Record<string, string> = {
  active: 'نشطة',
  trialing: 'فترة تجريبية',
  past_due: 'متأخرة الدفع',
  canceled: 'ملغاة',
  cancelled: 'ملغاة',
  expired: 'منتهية',
  incomplete: 'غير مكتملة',
};

function statusLabel(status: string): string {
  return STATUS_LABEL[status.toLowerCase()] ?? status;
}

function statusVariant(status: string): 'success' | 'danger' | 'neutral' {
  const key = status.toLowerCase();
  if (key === 'active' || key === 'trialing') return 'success';
  if (key === 'canceled' || key === 'cancelled' || key === 'expired') return 'danger';
  return 'neutral';
}

export function MembershipList({
  subscription,
  plans,
}: {
  subscription: Subscription | null;
  plans: Plan[];
}) {
  if (!subscription) {
    return (
      <EmptyState
        icon={<Layers />}
        title="لا توجد عضوية مرتبطة بحسابك"
        description={
          plans.length > 0
            ? 'اختر خطة عضوية لتفتح حزمة من الدورات دفعة واحدة.'
            : 'باقات العضوية غير متاحة حالياً. سجّل في الدورات مباشرة، وستظهر هنا أي عضوية تحصل عليها لاحقاً.'
        }
        action={
          <Button asChild variant="outline">
            <Link href="/courses">تصفّح الدورات</Link>
          </Button>
        }
      />
    );
  }

  const plan = subscription.plan;
  const active = statusVariant(subscription.status) === 'success';
  const periodEnd = formatDate(subscription.currentPeriodEnd);

  return (
    <div className="flex flex-col items-start gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
      <Badge variant={statusVariant(subscription.status)}>
        {active ? <Check className="size-3" aria-hidden /> : <X className="size-3" aria-hidden />}
        {statusLabel(subscription.status)}
      </Badge>
      <div className="flex min-w-0 w-full flex-1 items-center gap-3 sm:w-auto">
        <div className="min-w-0 text-start">
          <p className="truncate font-semibold text-foreground">{plan?.name ?? 'خطة الاشتراك'}</p>
          {plan && (
            <p className="text-sm text-muted-foreground">
              <Price money={plan.price} freeLabel={null} /> / {plan.interval}
            </p>
          )}
          {subscription.cancelAtPeriodEnd ? (
            <p className="text-xs text-warning">
              {periodEnd ? `ستُلغى في نهاية الفترة الحالية (${periodEnd}).` : 'ستُلغى في نهاية الفترة الحالية.'}
            </p>
          ) : (
            periodEnd && <p className="text-xs text-muted-foreground">تتجدّد في {periodEnd}</p>
          )}
        </div>
        <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Layers className="size-5" aria-hidden />
        </span>
      </div>
    </div>
  );
}
