export type TabbyCurrency = 'SAR' | 'AED';

export interface TabbyMarket {
  currency: TabbyCurrency;
  diallingCode: string;
  country: string;
  scriptHost: string;
}

const MARKETS: Record<TabbyCurrency, TabbyMarket> = {
  SAR: { currency: 'SAR', diallingCode: '966', country: 'sa', scriptHost: 'checkout.tabby.sa' },
  AED: { currency: 'AED', diallingCode: '971', country: 'ae', scriptHost: 'checkout.tabby.ai' },
};

const TABBY_STORES: readonly string[] = ['tabby', 'tabbyae'];
const NATIONAL_NUMBER = /^[1-9]\d{7,8}$/;
const TRUNK_PREFIX = /^\+?0/;

interface StoreGateway {
  name: string;
  currencies: readonly string[];
}

export function tabbyMarket(currency: string | null | undefined): TabbyMarket | null {
  const code = (currency ?? '').toUpperCase();
  return Object.hasOwn(MARKETS, code) ? MARKETS[code as TabbyCurrency] : null;
}

export function tabbyStoreFor<T extends StoreGateway>(gateways: readonly T[], currency: string | null | undefined): T | null {
  const market = tabbyMarket(currency);
  if (!market) return null;
  return (
    gateways.find(
      (gateway) =>
        TABBY_STORES.includes(gateway.name) && gateway.currencies.some((code) => code.toUpperCase() === market.currency),
    ) ?? null
  );
}

export function withTabbyStoreRules<T extends StoreGateway & { label: string }>(
  gateways: readonly T[],
  currency: string | null | undefined,
  methodLabel: string,
): T[] {
  const store = tabbyStoreFor(gateways, currency);
  return gateways
    .filter((gateway) => !TABBY_STORES.includes(gateway.name) || gateway === store)
    .map((gateway) => (gateway === store ? { ...gateway, label: methodLabel } : gateway));
}

function compactPhone(phone: string | null | undefined): string {
  return (phone ?? '').trim().replace(/[\s().-]/g, '').replace(/^\+?00/, '+');
}

export function marketPhone(phone: string | null | undefined, currency: string | null | undefined): string {
  const compact = compactPhone(phone);
  const market = tabbyMarket(currency);
  if (!market) return compact;
  const prefix = `+${market.diallingCode}`;
  const national = compact.startsWith(`${prefix}0`)
    ? compact.slice(prefix.length + 1)
    : TRUNK_PREFIX.test(compact)
      ? compact.replace(TRUNK_PREFIX, '')
      : null;
  return national !== null && NATIONAL_NUMBER.test(national) ? `${prefix}${national}` : compact;
}

function servesNumber(market: TabbyMarket, international: string): boolean {
  const prefix = `+${market.diallingCode}`;
  return international.startsWith(prefix) && NATIONAL_NUMBER.test(international.slice(prefix.length));
}

export type PhoneStanding = 'local' | 'foreign' | 'incomplete';

export function marketPhoneStanding(phone: string | null | undefined, currency: string | null | undefined): PhoneStanding {
  const market = tabbyMarket(currency);
  const international = marketPhone(phone, currency);
  if (market && international.startsWith(`+${market.diallingCode}`)) {
    return servesNumber(market, international) ? 'local' : 'incomplete';
  }
  return /^\+\d{8,15}$/.test(international) ? 'foreign' : 'incomplete';
}

export interface TabbyPreScoring {
  offered: boolean;
  checking: boolean;
  rejectionCode: string | null;
}

export function tabbyPreScoring(
  served: boolean,
  phone: PhoneStanding,
  checking: boolean,
  verdict: { eligible: boolean; code: string | null } | undefined,
): TabbyPreScoring {
  if (!served || phone === 'incomplete') return { offered: false, checking: false, rejectionCode: null };
  if (phone === 'foreign') return { offered: false, checking: false, rejectionCode: 'tabby_unavailable' };
  if (checking) return { offered: false, checking: true, rejectionCode: null };
  const rejected = verdict !== undefined && !verdict.eligible;
  return { offered: !rejected, checking: false, rejectionCode: rejected ? verdict.code ?? 'tabby_not_available' : null };
}

interface TabbyCurrencyDefault {
  gateways: readonly StoreGateway[];
  phone: string | null | undefined;
  displayCurrency: string;
  currencyWasChosen: boolean;
  pricedCurrencies: readonly string[];
}

export function tabbyDefaultCurrency({
  gateways,
  phone,
  displayCurrency,
  currencyWasChosen,
  pricedCurrencies,
}: TabbyCurrencyDefault): TabbyCurrency | null {
  if (currencyWasChosen || tabbyStoreFor(gateways, displayCurrency)) return null;
  const international = compactPhone(phone);
  const market = Object.values(MARKETS).find(
    (candidate) =>
      servesNumber(candidate, international) &&
      tabbyStoreFor(gateways, candidate.currency) !== null &&
      pricedCurrencies.some((code) => code.toUpperCase() === candidate.currency),
  );
  return market?.currency ?? null;
}

export function paymentMethodName(gateway: string | null | undefined, storedTitle: string | null, approvedLabel: string): string | null {
  return gateway != null && TABBY_STORES.includes(gateway) ? approvedLabel : storedTitle;
}

export interface TabbySnippetKeys {
  publicKey: string;
  merchantCode: string;
  scriptHost: string;
}

export function tabbySnippetKeys(
  gateways: ReadonlyArray<StoreGateway & { config: Record<string, unknown> }>,
  currency: string | null | undefined,
): TabbySnippetKeys | null {
  const market = tabbyMarket(currency);
  const config = tabbyStoreFor(gateways, currency)?.config;
  const publicKey = config?.public_key;
  const merchantCode = config?.merchant_code;
  return market && typeof publicKey === 'string' && publicKey !== '' && typeof merchantCode === 'string' && merchantCode !== ''
    ? { publicKey, merchantCode, scriptHost: market.scriptHost }
    : null;
}
