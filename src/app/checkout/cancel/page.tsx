import { ArrowLeft, ShoppingCart, XCircle } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Container } from '@/components/layout';
import { Button } from '@/components/ui';

export const metadata: Metadata = {
  title: 'تم إلغاء الدفع',
  description: 'تم إلغاء عملية الدفع.',
};

export default function CheckoutCancelPage() {
  return (
    <Container className="flex flex-1 items-center justify-center py-10">
      <div className="flex w-full max-w-lg flex-col items-center gap-6 rounded-2xl border border-border bg-card px-6 py-14 text-center shadow-lg sm:px-10">
        <div className="flex size-16 items-center justify-center rounded-full bg-danger-subtle">
          <XCircle className="size-8 text-danger" aria-hidden />
        </div>

        <div className="flex flex-col gap-3">
          <h1 className="text-2xl font-bold text-brand-600 sm:text-3xl">
            تم إلغاء عملية الدفع
          </h1>
          <p className="text-muted-foreground">
            لم تكتمل عملية الدفع ولم يتم خصم أي مبلغ. طلبك ما زال بانتظار الدفع، ويمكنك
            إكماله أو إلغاؤه من صفحة طلباتك.
          </p>
        </div>

        <div className="flex w-full flex-col gap-3">
          <Button asChild size="lg" block className="rounded-full">
            <Link href="/profile/orders">
              طلباتي
              <ArrowLeft className="size-5" aria-hidden />
            </Link>
          </Button>
          <Button asChild variant="ghost" block>
            <Link href="/courses">
              <ShoppingCart className="size-4" aria-hidden />
              تصفّح الدورات
            </Link>
          </Button>
        </div>
      </div>
    </Container>
  );
}
