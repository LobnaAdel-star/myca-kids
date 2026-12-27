'use client';

import { formatMoney, isFree, type Money } from '@/lib/api';
import type { Locale } from '@/lib/i18n/locale';
import { cn } from '@/lib/utils/cn';
import { useCurrency } from './context';

const PRICE_WORDING: Record<Locale, { numberLocale: string; free: string; approximate: (base: string) => string; note: (code: string, base: string) => string }> = {
  ar: {
    numberLocale: 'ar-EG-u-nu-latn',
    free: 'مجاناً',
    approximate: (base) => ` (سعر تقريبي محوّل — سيتم الخصم بعملة ${base})`,
    note: (code, base) => `الأسعار المعروضة بـ${code} تقريبية ومحوّلة بسعر صرف إرشادي. يتم الخصم فعلياً بعملة ${base}، ويظهر المبلغ النهائي عند إتمام الدفع.`,
  },
  en: {
    numberLocale: 'en-US',
    free: 'Free',
    approximate: (base) => ` (approximate converted price — you are charged in ${base})`,
    note: (code, base) => `Prices shown in ${code} are approximate, converted at an indicative rate. You are charged in ${base}, and the final amount appears at checkout.`,
  },
};

export function Price({
  money,
  lang = 'ar',
  locale = PRICE_WORDING[lang].numberLocale,
  freeLabel = PRICE_WORDING[lang].free,
  className,
  showApproximate = true,
}: {
  money: Money;
  lang?: Locale;
  locale?: string;
  freeLabel?: string | null;
  className?: string;
  showApproximate?: boolean;
}) {
  const currency = useCurrency();

  if (freeLabel !== null && isFree(money)) {
    return <span className={className}>{freeLabel}</span>;
  }

  const converted = currency.convert(money);
  const approximate = showApproximate && converted.currency !== money.currency;
  const formatted = currency.format(money, locale);

  if (!approximate) {
    return <span className={className}>{formatted}</span>;
  }

  const convertedText = formatMoney(converted, locale, { dropWholeFraction: true });

  return (
    <span className={cn('inline-flex items-baseline gap-0.5', className)}>
      <span aria-hidden>≈</span>
      <span>{convertedText}</span>
      <span className="sr-only">
        {PRICE_WORDING[lang].approximate(currency.base)}
      </span>
    </span>
  );
}

export function ApproximatePriceNote({ className, lang = 'ar' }: { className?: string; lang?: Locale }) {
  const currency = useCurrency();
  if (!currency.isConverted) return null;

  return (
    <p className={cn('text-start text-xs text-muted-foreground', className)}>
      {PRICE_WORDING[lang].note(currency.code, currency.base)}
    </p>
  );
}
