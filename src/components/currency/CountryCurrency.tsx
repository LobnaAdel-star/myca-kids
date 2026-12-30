'use client';

import { startTransition, useEffect, useRef } from 'react';
import { currencyForCountry } from '@/lib/currency/country';
import { CURRENCY_COOKIE } from '@/lib/currency/constants';
import { useCurrency } from '@/lib/currency/context';

// One geo lookup per browser session: the country does not change mid-session.
const SESSION_KEY = 'mc.geo_country';
const ISO_COUNTRY = /^[A-Z]{2}$/;

function readSavedPreference(): string | null {
  if (typeof document === 'undefined') return null;
  for (const part of document.cookie.split(';')) {
    const [name, ...rest] = part.trim().split('=');
    if (name === CURRENCY_COOKIE && rest.length > 0) {
      try {
        const value = decodeURIComponent(rest.join('=')).trim().toUpperCase();
        return value || null;
      } catch {
        return null;
      }
    }
  }
  return null;
}

/** undefined = nothing usable cached, so ask again. */
function readCachedCountry(): string | undefined {
  try {
    const raw = window.sessionStorage.getItem(SESSION_KEY);
    if (raw === null) return undefined;
    const upper = raw.trim().toUpperCase();
    return ISO_COUNTRY.test(upper) ? upper : undefined;
  } catch {
    return undefined;
  }
}

function cacheCountry(country: string): void {
  try {
    window.sessionStorage.setItem(SESSION_KEY, country);
  } catch {
    // Private mode: one lookup per page view instead of per session.
  }
}

function afterHydration(run: () => void): void {
  const idle = () => {
    if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(run, { timeout: 2000 });
    else setTimeout(run, 1);
  };
  if (document.readyState === 'complete') idle();
  else window.addEventListener('load', idle, { once: true });
}

/**
 * Applies the visitor's currency in the browser when the server could not resolve one
 * (it renders from the CDN country header and the saved cookie first). Only a real country
 * is cached, so a lookup that came back empty is retried on the next load, and the saved
 * currency cookie is never written here.
 */
export function CountryCurrency(): null {
  const { base, code, options, setCurrencyTransient, source } = useCurrency();
  const done = useRef(false);

  useEffect(() => {
    if (done.current) return;
    done.current = true;

    const priced = new Set(options.map((option) => option.code.toUpperCase()));
    const baseCode = base.toUpperCase();
    const current = code.toUpperCase();

    const apply = (target: string, nextSource: 'geo' | 'preference'): void => {
      if (target === baseCode || target === current || !priced.has(target)) return;
      afterHydration(() => startTransition(() => setCurrencyTransient(target, nextSource)));
    };

    const saved = readSavedPreference();
    if (saved && priced.has(saved)) {
      apply(saved, 'preference');
      return;
    }
    if (source !== 'default') return;

    const cached = readCachedCountry();
    if (cached !== undefined) {
      apply(currencyForCountry(cached), 'geo');
      return;
    }

    const controller = new AbortController();
    fetch('/api/geo', {
      signal: controller.signal,
      cache: 'no-store',
      credentials: 'same-origin',
      headers: { accept: 'application/json' },
    })
      .then((response) => (response.ok ? (response.json() as Promise<unknown>) : null))
      .then((data) => {
        const raw = typeof (data as { country?: unknown } | null)?.country === 'string'
          ? ((data as { country: string }).country).trim().toUpperCase()
          : '';
        const country = ISO_COUNTRY.test(raw) ? raw : null;
        if (country) cacheCountry(country);
        apply(currencyForCountry(country), 'geo');
      })
      .catch(() => {
        // No country answer: the visitor keeps the base currency.
      });

    return () => controller.abort();
  }, [base, code, options, setCurrencyTransient, source]);

  return null;
}
