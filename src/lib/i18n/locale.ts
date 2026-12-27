export type Locale = 'ar' | 'en';
export type Direction = 'rtl' | 'ltr';

export const DEFAULT_LOCALE: Locale = 'ar';
export const LOCALE_HEADER = 'x-locale';
export const ENGLISH_PREFIX = '/en';

export function localeFromPath(pathname: string): Locale {
  return pathname === ENGLISH_PREFIX || pathname.startsWith(`${ENGLISH_PREFIX}/`) ? 'en' : DEFAULT_LOCALE;
}

export function parseLocale(value: string | null | undefined): Locale {
  return value === 'en' ? 'en' : DEFAULT_LOCALE;
}

export function directionOf(locale: Locale): Direction {
  return locale === 'en' ? 'ltr' : 'rtl';
}
