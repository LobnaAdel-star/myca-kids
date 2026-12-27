import type { PaymentMethod } from '@/lib/api/payments';

const TABBY_STORES: readonly string[] = ['tabby', 'tabbyae'];

export type PaymentMarkName = 'visa' | 'mastercard' | 'paypal' | 'tabby';

export interface MarkAsset {
  src: string;
  label: string;
  tone: 'colour' | 'mono';
  width: number;
}

export const MARKS: Record<PaymentMarkName, MarkAsset> = {
  visa: { src: '/figma/checkout/pay-visa.svg', label: 'Visa', tone: 'colour', width: 44 },
  mastercard: {
    src: '/figma/checkout/pay-mastercard.svg',
    label: 'Mastercard',
    tone: 'colour',
    width: 44,
  },
  paypal: { src: '/figma/checkout/pay-paypal.svg', label: 'PayPal', tone: 'colour', width: 44 },
  tabby: { src: '/payments/tabby.svg', label: 'tabby', tone: 'mono', width: 52 },
};

const CARD_SCHEMES: PaymentMarkName[] = ['visa', 'mastercard'];

export function marksFor(gateway: PaymentMethod): PaymentMarkName[] {
  if (gateway.name === 'paypal') return ['paypal'];
  if (TABBY_STORES.includes(gateway.name)) return ['tabby'];
  return [...CARD_SCHEMES];
}

export function marksForAll(gateways: PaymentMethod[]): PaymentMarkName[] {
  const seen: PaymentMarkName[] = [];
  for (const gateway of gateways) {
    for (const mark of marksFor(gateway)) if (!seen.includes(mark)) seen.push(mark);
  }
  return seen;
}
