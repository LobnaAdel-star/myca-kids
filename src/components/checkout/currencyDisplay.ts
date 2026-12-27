export const WITHIN_TOTAL_LABEL = 'ضمن الإجمالي';

export function isCurrencyConverted(baseCurrency: string, chargedCurrency: string): boolean {
  return baseCurrency.trim().toUpperCase() !== chargedCurrency.trim().toUpperCase();
}

export interface ConversionQuote {
  base: { exponent: number; subtotalMinor: number };
  charged: { currency: string; exponent: number; totalMinor: number; exchangeRate: number };
}

export function toChargedMinor(quote: ConversionQuote, baseMinor: number): number {
  const rate = Number.isFinite(quote.charged.exchangeRate) && quote.charged.exchangeRate > 0 ? quote.charged.exchangeRate : 1;
  return Math.round(baseMinor * rate * 10 ** (quote.charged.exponent - quote.base.exponent));
}

export function formatChargedMinor(quote: ConversionQuote, minor: number): string {
  const digits = quote.charged.exponent;
  const amount = (minor / 10 ** digits).toLocaleString('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
  return `${amount} ${quote.charged.currency}`;
}

export function chargedPrice(quote: ConversionQuote, baseMinor: number): string {
  return formatChargedMinor(quote, toChargedMinor(quote, baseMinor));
}

export function chargedBreakdown(quote: ConversionQuote): { subtotal: string; discount: string } {
  const subtotalMinor = toChargedMinor(quote, quote.base.subtotalMinor);
  return {
    subtotal: formatChargedMinor(quote, subtotalMinor),
    discount: formatChargedMinor(quote, Math.max(0, subtotalMinor - quote.charged.totalMinor)),
  };
}
