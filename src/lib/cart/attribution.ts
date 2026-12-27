const STORAGE_KEY = 'lp_attr';
const LAST_TOUCH_KEY = 'lp_attr_last';
const CAPTURED_AT = 'captured_at';
const ATTRIBUTION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const MAX_VALUE_LENGTH = 190;

export const ATTRIBUTION_PARAM_KEYS = [
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
  'utm_id',
  'gclid',
  'fbclid',
  'msclkid',
  'ttclid',
] as const;

export const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'] as const;

export type Attribution = Readonly<Record<string, string>>;

function isRecordOfStrings(value: unknown): value is Record<string, string> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  return Object.values(value).every((v) => typeof v === 'string');
}

function isFresh(attribution: Attribution, now: number): boolean {
  const capturedAt = Date.parse(attribution[CAPTURED_AT] ?? '');
  return Number.isFinite(capturedAt) && capturedAt <= now && now - capturedAt < ATTRIBUTION_TTL_MS;
}

function clip(value: string): string {
  return value.slice(0, MAX_VALUE_LENGTH);
}

export function attributionFromUrl(search: string): Record<string, string> {
  const params = new URLSearchParams(search);
  const attr: Record<string, string> = {};
  for (const key of ATTRIBUTION_PARAM_KEYS) {
    const value = params.get(key)?.trim();
    if (value) attr[key] = clip(value);
  }
  return attr;
}

function storedAttribution(key: string): Attribution | null {
  const raw = window.localStorage.getItem(key);
  if (!raw) return null;
  const parsed: unknown = JSON.parse(raw);
  return isRecordOfStrings(parsed) && Object.keys(parsed).length > 0 ? parsed : null;
}

function currentTouch(now: number): Record<string, string> | null {
  const touch = attributionFromUrl(window.location.search);
  if (Object.keys(touch).length === 0) return null;

  if (document.referrer) touch.referrer = clip(document.referrer);
  touch.landing_page = clip(window.location.pathname + window.location.search);
  touch[CAPTURED_AT] = new Date(now).toISOString();
  return touch;
}

function dropIfExpired(key: string, now: number): void {
  const stored = storedAttribution(key);
  if (stored && !isFresh(stored, now)) window.localStorage.removeItem(key);
}

function readFresh(key: string, now: number): Attribution | null {
  if (typeof window === 'undefined') return null;
  try {
    const stored = storedAttribution(key);
    return stored && isFresh(stored, now) ? stored : null;
  } catch {
    return null;
  }
}

export function captureAttribution(now = Date.now()): void {
  if (typeof window === 'undefined') return;
  try {
    const touch = currentTouch(now);

    dropIfExpired(STORAGE_KEY, now);
    dropIfExpired(LAST_TOUCH_KEY, now);

    if (!touch) return;

    window.localStorage.setItem(LAST_TOUCH_KEY, JSON.stringify(touch));
    if (!window.localStorage.getItem(STORAGE_KEY)) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(touch));
    }
  } catch {
  }
}

export function carryQuery(path: string, search: string): string {
  const incoming = new URLSearchParams(attributionFromUrl(search));
  if ([...incoming.keys()].length === 0) return path;
  const hashAt = path.indexOf('#');
  const fragment = hashAt === -1 ? '' : path.slice(hashAt);
  const withoutFragment = hashAt === -1 ? path : path.slice(0, hashAt);
  const queryAt = withoutFragment.indexOf('?');
  const base = queryAt === -1 ? withoutFragment : withoutFragment.slice(0, queryAt);
  const own = new URLSearchParams(queryAt === -1 ? '' : withoutFragment.slice(queryAt + 1));
  for (const [key, value] of incoming) if (!own.has(key)) own.append(key, value);
  const query = own.toString();
  return `${base}${query ? `?${query}` : ''}${fragment}`;
}

export function readAttribution(now = Date.now()): Attribution | null {
  return readFresh(STORAGE_KEY, now);
}

export function readLastTouchAttribution(now = Date.now()): Attribution | null {
  return readFresh(LAST_TOUCH_KEY, now);
}

export function clearAttribution(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
    window.localStorage.removeItem(LAST_TOUCH_KEY);
  } catch {
  }
}
