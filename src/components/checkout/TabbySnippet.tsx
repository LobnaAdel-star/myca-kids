'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useId } from 'react';
import { toMajorUnits, type CartQuote, type Money } from '@/lib/api';
import { useCurrency } from '@/lib/currency';
import { localeFromPath } from '@/lib/i18n/locale';
import { cn } from '@/lib/utils/cn';
import { tabbySnippetKeys } from './tabbyStore';
import { usePaymentGateways } from './usePayments';

type SnippetKind = 'promo' | 'card';
type PromoSource = 'product' | 'cart';
type SnippetConstructor = new (options: Record<string, unknown>) => unknown;

const SNIPPETS: Record<SnippetKind, { file: string; component: string }> = {
  promo: { file: 'tabby-promo.js', component: 'TabbyPromo' },
  card: { file: 'tabby-card.js', component: 'TabbyCard' },
};

const constructors = new Map<string, Promise<SnippetConstructor>>();

function loadSnippet(src: string, component: string): Promise<SnippetConstructor> {
  const cached = constructors.get(src);
  if (cached) return cached;
  const pending = new Promise<SnippetConstructor>((resolve, reject) => {
    const element = document.createElement('script');
    element.src = src;
    element.async = true;
    const fail = () => {
      constructors.delete(src);
      element.remove();
      reject(new Error(`could not load ${src}`));
    };
    element.onload = () => {
      const Snippet = (window as unknown as Record<string, SnippetConstructor | undefined>)[component];
      if (Snippet) resolve(Snippet);
      else fail();
    };
    element.onerror = fail;
    document.head.appendChild(element);
  });
  constructors.set(src, pending);
  return pending;
}

interface TabbySnippetProps {
  kind: SnippetKind;
  amount: string;
  currency: string;
  source?: PromoSource;
  className?: string;
}

function TabbySnippet({ kind, amount, currency, source, className }: TabbySnippetProps) {
  const containerId = `tabby-${kind}-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const locale = localeFromPath(usePathname());
  const keys = tabbySnippetKeys(usePaymentGateways().data?.gateways ?? [], currency);
  const publicKey = keys?.publicKey;
  const merchantCode = keys?.merchantCode;
  const scriptHost = keys?.scriptHost;

  useEffect(() => {
    if (!publicKey || !merchantCode || !scriptHost) return;
    let stale = false;
    const { file, component } = SNIPPETS[kind];
    loadSnippet(`https://${scriptHost}/${file}`, component)
      .then((Snippet) => {
        const container = document.getElementById(containerId);
        if (stale || !container) return;
        container.replaceChildren();
        return new Snippet({
          selector: `#${containerId}`,
          currency,
          price: amount,
          lang: locale,
          ...(source ? { source } : {}),
          publicKey,
          merchantCode,
        });
      })
      .catch(() => undefined);
    return () => {
      stale = true;
    };
  }, [kind, amount, currency, source, locale, publicKey, merchantCode, scriptHost, containerId]);

  if (!publicKey || !merchantCode || !scriptHost) return null;
  return <div id={containerId} className={cn('min-w-0', className)} />;
}

function decimalAmount(money: Money): string {
  return toMajorUnits(money).toFixed(2);
}

export function TabbyPricePromo({ price, className }: { price: Money | null | undefined; className?: string }) {
  const display = useCurrency();
  if (!price || price.amount <= 0) return null;
  const shown = display.convert(price);
  return <TabbySnippet kind="promo" source="product" amount={decimalAmount(shown)} currency={shown.currency.toUpperCase()} className={className} />;
}

function chargedTotal(quote: CartQuote): Money {
  return { amount: quote.charged.totalMinor, currency: quote.charged.currency };
}

export function TabbyCartPromo({ quote, className }: { quote: CartQuote | null; className?: string }) {
  if (!quote || quote.charged.totalMinor <= 0) return null;
  return <TabbySnippet kind="promo" source="cart" amount={decimalAmount(chargedTotal(quote))} currency={quote.charged.currency.toUpperCase()} className={className} />;
}

export function TabbyCheckoutCard({ quote, className }: { quote: CartQuote | null; className?: string }) {
  if (!quote || quote.charged.totalMinor <= 0) return null;
  return <TabbySnippet kind="card" amount={decimalAmount(chargedTotal(quote))} currency={quote.charged.currency.toUpperCase()} className={className} />;
}
