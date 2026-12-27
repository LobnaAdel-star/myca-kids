import { defaultCountries, parseCountry } from 'react-international-phone';

export interface CurrencyDisplay {
  name: string;
  iso2: string | null;
}

const COUNTRIES = new Set(defaultCountries.map((country) => parseCountry(country).iso2));
const RESOLVED = new Map<string, CurrencyDisplay>();

let arabicNames: Intl.DisplayNames | null = null;

function arabicName(code: string): string | null {
  try {
    arabicNames ??= new Intl.DisplayNames(['ar'], { type: 'currency' });
    const name = arabicNames.of(code);
    return !name || name === code ? null : name;
  } catch {
    return null;
  }
}

function resolve(code: string): CurrencyDisplay {
  const country = code.slice(0, 2).toLowerCase();
  return {
    name: arabicName(code) ?? '',
    iso2: COUNTRIES.has(country) ? country : null,
  };
}

export function currencyDisplay(code: string, apiName: string): CurrencyDisplay {
  const key = code.toUpperCase();
  let display = RESOLVED.get(key);
  if (!display) {
    display = resolve(key);
    RESOLVED.set(key, display);
  }
  return { name: display.name || apiName || key, iso2: display.iso2 };
}
