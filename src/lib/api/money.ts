export interface Money {
  amount: number;
  currency: string;
}

const EXPONENT_OVERRIDES: Record<string, number> = {
  BHD: 3,
  IQD: 3,
  JOD: 3,
  KWD: 3,
  OMR: 3,
  TND: 3,
  JPY: 0,
  KRW: 0,
};

export function currencyExponent(currency: string): number {
  return EXPONENT_OVERRIDES[currency.toUpperCase()] ?? 2;
}

export function toMajorUnits(money: Money): number {
  return money.amount / 10 ** currencyExponent(money.currency);
}

export function fromMajor(value: number, currency: string): Money {
  const ccy = currency.toUpperCase();
  const amount = Number.isFinite(value) ? value : 0;
  return { amount: Math.round(amount * 10 ** currencyExponent(ccy)), currency: ccy };
}

export function baseCurrency(): string {
  return (process.env.NEXT_PUBLIC_BASE_CURRENCY ?? 'USD').toUpperCase();
}

export function catalogCurrency(): string {
  return baseCurrency();
}

export interface DisplayRate {
  code: string;
  rate: number;
  exponent?: number;
}

export function convertMoney(money: Money, target: DisplayRate): Money {
  const code = target.code.toUpperCase();
  if (!code || code === money.currency.toUpperCase()) return money;
  const rate = Number.isFinite(target.rate) && target.rate > 0 ? target.rate : 1;
  return fromMajor(toMajorUnits(money) * rate, code);
}

export function isApproximate(money: Money, base = baseCurrency()): boolean {
  return money.amount > 0 && money.currency.toUpperCase() !== base.toUpperCase();
}

const NARROW_SYMBOLS = new Map<string, string | null>();

function narrowSymbol(currency: string): string | null {
  const key = currency.toUpperCase();
  const cached = NARROW_SYMBOLS.get(key);
  if (cached !== undefined) return cached;

  let symbol: string | null = null;
  try {
    const value = new Intl.NumberFormat('en', {
      style: 'currency',
      currency: key,
      currencyDisplay: 'narrowSymbol',
    })
      .formatToParts(0)
      .find((part) => part.type === 'currency')?.value;
    symbol = value && !/\p{L}/u.test(value) ? value : null;
  } catch {
    symbol = null;
  }

  NARROW_SYMBOLS.set(key, symbol);
  return symbol;
}

export function formatMoney(
  money: Money,
  locale = 'ar-EG',
  options: { dropWholeFraction?: boolean } = {},
): string {
  const digits = currencyExponent(money.currency);
  const amount = toMajorUnits(money);
  const whole = options.dropWholeFraction === true && Number.isInteger(amount);

  try {
    const formatter = new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: money.currency,
      minimumFractionDigits: whole ? 0 : digits,
      maximumFractionDigits: whole ? 0 : digits,
    });

    const symbol = narrowSymbol(money.currency);
    if (!symbol) return formatter.format(amount);

    return formatter
      .formatToParts(amount)
      .map((part) => (part.type === 'currency' ? symbol : part.value))
      .join('');
  } catch {
    return `${amount.toFixed(whole ? 0 : digits)} ${money.currency}`;
  }
}

export function isFree(money: Money): boolean {
  return money.amount <= 0;
}

export function sumMoney(items: Money[]): Money {
  if (items.length === 0) return { amount: 0, currency: catalogCurrency() };
  const currency = items[0].currency;
  for (const m of items) {
    if (m.currency !== currency) {
      throw new Error(`sumMoney: mixed currencies (${currency} vs ${m.currency})`);
    }
  }
  return { amount: items.reduce((sum, m) => sum + m.amount, 0), currency };
}

export function subtractMoney(a: Money, b: Money): Money {
  if (a.currency !== b.currency) {
    throw new Error(`subtractMoney: mixed currencies (${a.currency} vs ${b.currency})`);
  }
  return { amount: Math.max(0, a.amount - b.amount), currency: a.currency };
}
