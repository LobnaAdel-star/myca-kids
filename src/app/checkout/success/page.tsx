import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { Container } from '@/components/layout';
import { OrderStatusPanel } from '@/components/checkout';
import { APP_HANDOFF_COOKIE } from '@/lib/cart/handoff';

export const metadata: Metadata = {
  title: 'حالة الطلب',
  description: 'حالة طلبك بعد الدفع.',
  robots: { index: false, follow: false },
};

function first(value: string | string[] | undefined): string | null {
  const raw = Array.isArray(value) ? value[0] : value;
  const trimmed = raw?.trim();
  return trimmed ? trimmed : null;
}

export default async function CheckoutSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  const orderId =
    first(params.order) ?? first(params.order_id) ?? first(params.orderId) ?? null;
  const openedFromApp = (await cookies()).get(APP_HANDOFF_COOKIE)?.value === '1';

  return (
    <Container className="flex flex-1 flex-col py-10">
      <OrderStatusPanel orderId={orderId} openedFromApp={openedFromApp} />
    </Container>
  );
}
