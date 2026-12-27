import type { PaidOrder } from '@/lib/api';

export interface MetaPurchaseEvent {
  eventID: string;
  params: {
    value: number;
    currency: string;
    content_type: 'product';
    content_ids: string[];
    contents: { id: string; quantity: number }[];
    num_items: number;
  };
}

export interface ClaimStore {
  has(key: string): boolean;
  mark(key: string): void;
}

const CLAIM_PREFIX = 'lms:meta-pixel:purchase:';
const COOKIE_PREFIX = 'lms_mp_purchase_';
const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 400;

const claimedThisPage = new Set<string>();

function chargedMajor(order: PaidOrder): number {
  const exponent = Math.max(0, order.totalExponent);
  return Number((order.totalMinor / 10 ** exponent).toFixed(exponent));
}

export function metaPurchaseEvent(order: PaidOrder): MetaPurchaseEvent | null {
  const eventID = String(order.id ?? '').trim();
  if (!eventID || !order.grantsAccess || !order.collectedLive || order.totalMinor <= 0 || !order.currency) return null;

  const contents = order.items.map((item) => ({
    id: String(item.courseId ?? item.bootcampId ?? item.bundleId ?? item.id),
    quantity: item.quantity,
  }));

  return {
    eventID,
    params: {
      value: chargedMajor(order),
      currency: order.currency.toUpperCase(),
      content_type: 'product',
      content_ids: contents.map((content) => content.id),
      contents,
      num_items: contents.reduce((sum, content) => sum + content.quantity, 0),
    },
  };
}

function cookieName(key: string): string {
  return `${COOKIE_PREFIX}${key.slice(CLAIM_PREFIX.length).replace(/[^\w-]/g, '')}`;
}

export function browserClaimStore(): ClaimStore {
  return {
    has(key) {
      try {
        if (window.localStorage.getItem(key) !== null) return true;
      } catch {}
      try {
        return document.cookie.split('; ').some((pair) => pair.startsWith(`${cookieName(key)}=`));
      } catch {
        return false;
      }
    },
    mark(key) {
      try {
        window.localStorage.setItem(key, String(Date.now()));
      } catch {}
      try {
        const secure = window.location.protocol === 'https:' ? '; Secure' : '';
        document.cookie = `${cookieName(key)}=1; Max-Age=${COOKIE_MAX_AGE_SECONDS}; Path=/checkout; SameSite=Lax${secure}`;
      } catch {}
    },
  };
}

export function claimMetaPurchase(eventID: string, store: ClaimStore): boolean {
  const key = `${CLAIM_PREFIX}${eventID}`;
  if (claimedThisPage.has(key)) return false;
  claimedThisPage.add(key);
  if (store.has(key)) return false;
  store.mark(key);
  return true;
}

export function underTabLock(eventID: string, run: () => void): void {
  const locks = typeof navigator === 'undefined' ? undefined : navigator.locks;
  if (!locks) {
    run();
    return;
  }
  locks.request(`${CLAIM_PREFIX}${eventID}`, () => run()).catch(() => undefined);
}
