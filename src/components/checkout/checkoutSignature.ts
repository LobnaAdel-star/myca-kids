import type { CartItem } from '@/lib/cart';

export interface CheckoutSignatureInput {
  items: Pick<CartItem, 'type' | 'id'>[];
  gateway: string | null;
  couponCode: string | null;
  currency: string | null;
}

function normalise(value: string | null): string {
  return (value ?? '').trim().toLowerCase();
}

export function checkoutRequestSignature(input: CheckoutSignatureInput): string {
  const items = input.items
    .map((item) => `${item.type}:${item.id}`)
    .sort()
    .join(',');

  return [
    items,
    normalise(input.gateway),
    normalise(input.couponCode),
    normalise(input.currency),
  ].join('|');
}
