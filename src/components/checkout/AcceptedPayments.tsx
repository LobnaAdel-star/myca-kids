'use client';

import { ShieldCheck } from 'lucide-react';
import { useCurrency } from '@/lib/currency';
import { cn } from '@/lib/utils/cn';
import { marksForAll } from './paymentMarks';
import { PaymentMarkStrip } from './PaymentMarkStrip';
import { isTabbyGateway } from './checkoutAddress';
import { usePaymentGateways } from './usePayments';

export function AcceptedPayments({
  caption = 'وسائل الدفع المتاحة',
  className,
}: {
  caption?: string;
  className?: string;
}) {
  const { data } = usePaymentGateways();
  const { code: currency } = useCurrency();
  const marks = marksForAll(
    (data?.gateways ?? []).filter((gateway) => !isTabbyGateway(gateway.name) || gateway.currencies.includes(currency)),
  );

  if (marks.length === 0) return null;

  return (
    <div className={cn('flex flex-wrap items-center gap-x-3 gap-y-2', className)}>
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
        <ShieldCheck className="size-4 text-success" aria-hidden />
        {caption}
      </span>
      <PaymentMarkStrip marks={marks} />
    </div>
  );
}
