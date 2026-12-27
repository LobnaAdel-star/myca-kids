import type { PaidOrder } from '@/lib/api';

export type ToMajor = (minor: number, currency: string) => number;

interface PurchaseItem {
  item_id: string;
  item_name: string;
  quantity: number;
  price?: number;
}

function sameCurrency(a: string | null, b: string): boolean {
  return a !== null && a.toUpperCase() === b.toUpperCase();
}

function purchaseItems(order: PaidOrder, toMajor: ToMajor): PurchaseItem[] {
  return order.items.map((item) => ({
    item_id: String(item.courseId ?? item.bootcampId ?? item.bundleId ?? item.id),
    item_name: item.title,
    quantity: item.quantity,
    ...(sameCurrency(item.baseCurrency, order.currency)
      ? { price: toMajor(item.basePriceMinor, order.currency) }
      : {}),
  }));
}

export function isFreeOrder(order: PaidOrder): boolean {
  return order.totalMinor <= 0;
}

export function purchasePayload(order: PaidOrder, toMajor: ToMajor) {
  return {
    ecommerce: {
      transaction_id: String(order.id),
      value: toMajor(order.totalMinor, order.currency),
      currency: order.currency,
      items: purchaseItems(order, toMajor),
    },
  };
}
