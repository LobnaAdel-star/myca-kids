import { FALLBACK_CURRENCY, currencyForCountry } from './country';

export type InitialCurrencySource = 'preference' | 'geo' | 'default';

export interface InitialCurrency {
  code: string;
  source: InitialCurrencySource;
}

const ISO_COUNTRY = /^[A-Z]{2}$/;

// Cloudflare sends XX for unknown and T1 for Tor exits.
const NOT_A_COUNTRY = new Set(['XX', 'T1']);

export const COUNTRY_HEADERS = [
  'cf-ipcountry',
  'x-vercel-ip-country',
  'cloudfront-viewer-country',
] as const;

/** The visitor's country as the CDN reports it, or null when it does not say. */
export function countryFromHeaders(
  read: (name: string) => string | null | undefined,
): string | null {
  for (const header of COUNTRY_HEADERS) {
    const value = (read(header) ?? '').trim().toUpperCase();
    if (ISO_COUNTRY.test(value) && !NOT_A_COUNTRY.has(value)) return value;
  }
  return null;
}

/** One cookie's value from a Cookie header, or null. */
export function cookieValue(cookieHeader: string | null | undefined, name: string): string | null {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key !== name || rest.length === 0) continue;
    try {
      return decodeURIComponent(rest.join('=')).trim() || null;
    } catch {
      return null;
    }
  }
  return null;
}

/**
 * The currency the server renders with, so the first paint is already the visitor's currency:
 * their own saved choice, else the country the CDN reports, else USD.
 *
 * Only currencies the site actually prices are ever used; a country whose currency is not
 * priced keeps the base display (USD). The base price and the charged currency never change.
 */
export function resolveInitialCurrency({
  saved,
  country,
  priced,
  base,
}: {
  saved: string | null;
  country: string | null;
  priced: readonly string[];
  base: string;
}): InitialCurrency {
  const available = new Set(priced.map((code) => code.trim().toUpperCase()));
  const baseCode = base.trim().toUpperCase();
  const fallback = available.has(FALLBACK_CURRENCY) ? FALLBACK_CURRENCY : baseCode;

  const savedCode = saved?.trim().toUpperCase() ?? '';
  if (savedCode && available.has(savedCode)) return { code: savedCode, source: 'preference' };

  const countryCode = (country ?? '').trim().toUpperCase();
  const usableCountry =
    ISO_COUNTRY.test(countryCode) && !NOT_A_COUNTRY.has(countryCode) ? countryCode : null;
  const fromCountry = usableCountry ? currencyForCountry(usableCountry) : '';
  if (usableCountry && fromCountry && available.has(fromCountry)) {
    return { code: fromCountry, source: 'geo' };
  }

  return { code: fallback, source: 'default' };
}
