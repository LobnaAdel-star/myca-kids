import { hasOpenEnrolment, readRegistrationDetails } from './registration';
import { MAX_CART_ITEMS, type AddItemResult, type CartItem, type CartState } from './types';

const STORAGE_KEY_V3 = 'lms:cart:v3';
const STORAGE_KEY_V2 = 'lms:cart:v2';
const STORAGE_KEY_V1 = 'lms:cart:v1';
/**
 * Items set aside while a landing page takes payment for its own product (pay on the page).
 * They come back into the cart on the next page load outside /checkout, so the order page
 * can still clear the paid cart without losing them.
 */
const PARKED_KEY = 'lms:cart:parked';

const EMPTY_STATE: CartState = Object.freeze({
  items: [],
  couponCode: null,
  idempotencyKey: '',
});

function newIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

let state: CartState = EMPTY_STATE;
let migratedV1 = false;
let migratedV2 = false;
let hydrated = false;
const listeners = new Set<() => void>();

function readItems(value: unknown): CartItem[] {
  if (!Array.isArray(value)) return [];
  const items: CartItem[] = [];
  for (const entry of value) {
    if (!entry || typeof entry !== 'object') continue;
    const raw = entry as Record<string, unknown>;
    const id = raw.id;
    const type = raw.type;
    if ((type !== 'course' && type !== 'bundle' && type !== 'bootcamp') || (typeof id !== 'string' && typeof id !== 'number')) continue;
    if (!String(id)) continue;
    const registration = type === 'bootcamp' ? readRegistrationDetails(raw.registration) : undefined;
    items.push({
      type,
      id: String(id),
      slug: typeof raw.slug === 'string' ? raw.slug : '',
      title: typeof raw.title === 'string' ? raw.title : '',
      thumbnailUrl: typeof raw.thumbnailUrl === 'string' ? raw.thumbnailUrl : null,
      ...(registration ? { registration } : {}),
      ...(type !== 'bundle' && typeof raw.registrationLink === 'string' && raw.registrationLink.length <= 2048
        ? { registrationLink: raw.registrationLink }
        : {}),
    });
    if (items.length >= MAX_CART_ITEMS) break;
  }
  return items;
}

function persist(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY_V3, JSON.stringify(state));
  } catch {
  }
}

function notify(): void {
  for (const listener of listeners) listener();
}

function setState(next: CartState): void {
  state = next;
  persist();
  notify();
}

function migrateV1IfNeeded(): void {
  if (migratedV1) return;
  migratedV1 = true;
  if (typeof window === 'undefined') return;
  try {
    if (window.localStorage.getItem(STORAGE_KEY_V3) !== null) return;
    const raw = window.localStorage.getItem(STORAGE_KEY_V1);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const migratedState: CartState = {
      items: (Array.isArray(parsed.items) ? parsed.items : []).flatMap((entry) => {
        if (!entry || typeof entry !== 'object') return [];
        const row = entry as Record<string, unknown>;
        const courseId = row.courseId;
        if ((typeof courseId !== 'string' && typeof courseId !== 'number') || !String(courseId)) return [];
        return [{ type: 'course' as const, id: String(courseId), slug: typeof row.slug === 'string' ? row.slug : '', title: typeof row.title === 'string' ? row.title : '', thumbnailUrl: typeof row.thumbnailUrl === 'string' ? row.thumbnailUrl : null }];
      }).slice(0, MAX_CART_ITEMS),
      couponCode: typeof parsed.couponCode === 'string' ? parsed.couponCode : null,
      idempotencyKey: newIdempotencyKey(),
    };
    window.localStorage.setItem(STORAGE_KEY_V3, JSON.stringify(migratedState));
  } catch {
  }
}

function migrateV2IfNeeded(): void {
  if (migratedV2) return;
  migratedV2 = true;
  if (typeof window === 'undefined') return;
  try {
    if (window.localStorage.getItem(STORAGE_KEY_V3) !== null) return;
    const raw = window.localStorage.getItem(STORAGE_KEY_V2);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const legacy = Array.isArray(parsed.items) ? parsed.items : [];
    const items: CartItem[] = legacy.flatMap((entry) => {
      if (!entry || typeof entry !== 'object') return [];
      const row = entry as Record<string, unknown>;
      const courseId = row.courseId;
      if ((typeof courseId !== 'string' && typeof courseId !== 'number') || !String(courseId)) return [];
      return [{ type: 'course' as const, id: String(courseId), slug: typeof row.slug === 'string' ? row.slug : '', title: typeof row.title === 'string' ? row.title : '', thumbnailUrl: typeof row.thumbnailUrl === 'string' ? row.thumbnailUrl : null }];
    }).slice(0, MAX_CART_ITEMS);
    window.localStorage.setItem(STORAGE_KEY_V3, JSON.stringify({ items, couponCode: typeof parsed.couponCode === 'string' ? parsed.couponCode : null, idempotencyKey: newIdempotencyKey() } satisfies CartState));
  } catch {}
}

function readFromStorage(): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_V3);
    const parsed = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
    const key = parsed.idempotencyKey;
    const items = readItems(parsed.items);
    state = {
      items,
      couponCode: typeof parsed.couponCode === 'string' ? parsed.couponCode : null,
      idempotencyKey: typeof key === 'string' && key ? key : newIdempotencyKey(),
    };
  } catch {
    state = { items: [], couponCode: null, idempotencyKey: newIdempotencyKey() };
  }
}

function readParked(): CartItem[] {
  try {
    const raw = window.localStorage.getItem(PARKED_KEY);
    return raw ? readItems(JSON.parse(raw)) : [];
  } catch {
    return [];
  }
}

function restoreParked(): void {
  if (window.location.pathname.startsWith('/checkout')) return;
  const parked = readParked();
  if (parked.length === 0) return;
  try {
    window.localStorage.removeItem(PARKED_KEY);
  } catch {}
  const items = [...state.items];
  for (const item of parked) {
    if (items.length >= MAX_CART_ITEMS) break;
    if (!items.some((i) => i.type === item.type && i.id === item.id)) items.push(item);
  }
  if (items.length === state.items.length) return;
  state = { ...state, items, couponCode: hasOpenEnrolment(items) ? null : state.couponCode };
  persist();
}

function hydrate(): void {
  if (hydrated || typeof window === 'undefined') return;
  hydrated = true;
  migrateV2IfNeeded();
  if (window.localStorage.getItem(STORAGE_KEY_V3) === null) migrateV1IfNeeded();
  readFromStorage();
  restoreParked();
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key !== STORAGE_KEY_V3) return;
    readFromStorage();
    notify();
  });
}

export const cartStore = {
  getServerSnapshot(): CartState {
    return EMPTY_STATE;
  },
  getSnapshot(): CartState {
    hydrate();
    return state;
  },
  subscribe(listener: () => void): () => void {
    hydrate();
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  isInCart(type: CartItem['type'], id: string): boolean {
    hydrate();
    return state.items.some((item) => item.type === type && item.id === id);
  },
  addItem(item: CartItem): AddItemResult {
    hydrate();
    if (state.items.some((i) => i.type === item.type && i.id === item.id)) {
      return { ok: false, reason: 'already_in_cart' };
    }
    if (state.items.length >= MAX_CART_ITEMS) {
      return { ok: false, reason: 'cart_full' };
    }
    const items = [...state.items, item];
    setState({ ...state, items, couponCode: hasOpenEnrolment(items) ? null : state.couponCode });
    return { ok: true };
  },
  removeItem(type: CartItem['type'], id: string): void {
    hydrate();
    const items = state.items.filter((i) => i.type !== type || i.id !== id);
    if (items.length === state.items.length) return;
    setState({ ...state, items });
  },
  // Adding an open-enrolment bootcamp drops a coupon already in the cart (a general coupon
  // never applies to it); one typed or linked afterwards is kept, and the API decides: only a
  // coupon made for that bootcamp by name applies.
  setCoupon(code: string | null): void {
    hydrate();
    if (state.couponCode === code) return;
    setState({ ...state, couponCode: code });
  },
  clear(): void {
    hydrate();
    setState({ items: [], couponCode: null, idempotencyKey: newIdempotencyKey() });
  },
  /** Sets every item but this one aside (see PARKED_KEY); they return on a later page load. */
  parkAllBut(type: CartItem['type'], id: string): void {
    hydrate();
    const others = state.items.filter((i) => i.type !== type || i.id !== id);
    if (others.length === 0) return;
    const parked = readParked();
    for (const item of others) {
      if (!parked.some((p) => p.type === item.type && p.id === item.id)) parked.push(item);
    }
    try {
      window.localStorage.setItem(PARKED_KEY, JSON.stringify(parked.slice(0, MAX_CART_ITEMS)));
    } catch {
      return;
    }
    setState({ ...state, items: state.items.filter((i) => i.type === type && i.id === id) });
  },
  getIdempotencyKey(): string {
    hydrate();
    return state.idempotencyKey;
  },
  resetIdempotencyKey(): void {
    hydrate();
    setState({ ...state, idempotencyKey: newIdempotencyKey() });
  },
};
