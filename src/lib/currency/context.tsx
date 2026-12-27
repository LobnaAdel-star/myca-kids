'use client';

import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import {
  baseCurrency,
  convertMoney,
  formatMoney,
  type DisplayCurrency,
  type Money,
} from '@/lib/api';
import { CURRENCY_COOKIE, CURRENCY_COOKIE_MAX_AGE } from './constants';

export interface CurrencyContextValue {
  code: string;
  base: string;
  source: 'preference' | 'geo' | 'language' | 'default';
  options: DisplayCurrency[];
  isConverted: boolean;
  convert: (money: Money) => Money;
  format: (money: Money, locale?: string) => string;
  /** The visitor's own choice: applies it and remembers it in the cookie. */
  setCurrency: (code: string) => void;
  /** Applies a currency for this page view only, never writing the cookie. */
  setCurrencyTransient: (code: string, source?: CurrencyContextValue['source']) => void;
}

const CurrencyContext = createContext<CurrencyContextValue | null>(null);

export interface CurrencyProviderProps {
  children: ReactNode;
  initialCode: string;
  initialSource: CurrencyContextValue['source'];
  currencies: DisplayCurrency[];
  base: string;
}

export function CurrencyProvider({
  children,
  initialCode,
  initialSource,
  currencies,
  base,
}: CurrencyProviderProps) {
  const [code, setCode] = useState(() => initialCode.toUpperCase());
  const [source, setSource] = useState<CurrencyContextValue['source']>(initialSource);

  const value = useMemo<CurrencyContextValue>(() => {
    const baseCode = (base || baseCurrency()).toUpperCase();
    const byCode = new Map(currencies.map((c) => [c.code.toUpperCase(), c]));

    const active = byCode.get(code) ?? {
      code: baseCode,
      name: baseCode,
      symbol: '',
      exponent: 2,
      isBase: true,
      rate: 1,
    };

    const convert = (money: Money): Money =>
      money.currency.toUpperCase() === baseCode
        ? convertMoney(money, { code: active.code, rate: active.rate })
        : money;

    const apply = (next: string, nextSource?: CurrencyContextValue['source']): void => {
      const upper = next.toUpperCase();
      if (!byCode.has(upper) && upper !== baseCode) return;
      setCode(upper);
      if (nextSource) setSource(nextSource);
    };

    return {
      code: active.code.toUpperCase(),
      base: baseCode,
      source,
      options: currencies,
      isConverted: active.code.toUpperCase() !== baseCode,
      convert,
      format: (money, locale) => formatMoney(convert(money), locale),
      setCurrency: (next: string) => {
        const upper = next.toUpperCase();
        if (!byCode.has(upper) && upper !== baseCode) return;
        setCode(upper);
        setSource('preference');
        document.cookie = `${CURRENCY_COOKIE}=${encodeURIComponent(upper)}; path=/; max-age=${CURRENCY_COOKIE_MAX_AGE}; samesite=lax`;
      },
      setCurrencyTransient: apply,
    };
  }, [code, source, currencies, base]);

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
}

export function useCurrency(): CurrencyContextValue {
  const ctx = useContext(CurrencyContext);
  return useMemo<CurrencyContextValue>(() => {
    if (ctx) return ctx;
    const baseCode = baseCurrency();
    return {
      code: baseCode,
      base: baseCode,
      source: 'default',
      options: [],
      isConverted: false,
      convert: (money) => money,
      format: (money, locale) => formatMoney(money, locale),
      setCurrency: () => {},
      setCurrencyTransient: () => {},
    };
  }, [ctx]);
}
