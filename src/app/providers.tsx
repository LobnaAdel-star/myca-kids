'use client';

import { DirectionProvider } from '@radix-ui/react-direction';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect, useState, type ReactNode } from 'react';
import type { DisplayCurrency } from '@/lib/api';
import { captureAttribution } from '@/lib/cart/attribution';
import { clearLegacyStorage } from '@/lib/legacy-storage';
import type { Direction } from '@/lib/i18n/locale';
import { CurrencyProvider } from '@/lib/currency';
import { CountryCurrency } from '@/components/currency/CountryCurrency';
import { config as zodConfig } from 'zod';

// Zod probes `new Function('')` on first parse to pick a faster validator. The site's CSP has no
// 'unsafe-eval', so that probe is logged as a CSP violation (Lighthouse Best Practices > Issues).
// Validators run fine without it.
zodConfig({ jitless: true });

export interface CurrencyBootstrap {
  code: string;
  source: 'preference' | 'geo' | 'language' | 'default';
  base: string;
  currencies: DisplayCurrency[];
}

export function Providers({
  children,
  currency,
  dir,
}: {
  children: ReactNode;
  currency: CurrencyBootstrap;
  dir: Direction;
}) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000,
            refetchOnWindowFocus: false,
            retry: 1,
          },
        },
      }),
  );

  useEffect(() => {
    captureAttribution();

    try {
      clearLegacyStorage(window.localStorage);
    } catch {
      // Storage refused: the marker is never written, so the next visit tries again.
    }
  }, []);

  return (
    <DirectionProvider dir={dir}>
      <QueryClientProvider client={queryClient}>
        <CurrencyProvider
          initialCode={currency.code}
          initialSource={currency.source}
          base={currency.base}
          currencies={currency.currencies}
        >
          <CountryCurrency />
          {children}
        </CurrencyProvider>
      </QueryClientProvider>
    </DirectionProvider>
  );
}
