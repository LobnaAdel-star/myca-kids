import type { PaidOrder } from '../api/payments';

type PaymentStatus = Pick<PaidOrder, 'id' | 'isPaid'>;

export function paidAppReturnPath(
  openedFromApp: boolean,
  order: PaymentStatus | null,
): string | null {
  if (!openedFromApp || !order?.isPaid) return null;
  return `/app/return?order=${encodeURIComponent(String(order.id))}`;
}

export async function confirmAppReturnPayment(
  orderId: string | string[] | undefined,
  loadOrder: (id: string) => Promise<PaymentStatus>,
): Promise<boolean> {
  if (typeof orderId !== 'string' || !/^[1-9][0-9]*$/.test(orderId)) return false;

  try {
    const order = await loadOrder(orderId);
    return String(order.id) === orderId && order.isPaid;
  } catch {
    return false;
  }
}
