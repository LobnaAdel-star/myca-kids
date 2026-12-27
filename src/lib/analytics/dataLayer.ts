type DataLayerEntry = Record<string, unknown>;

declare global {
  interface Window {
    dataLayer?: DataLayerEntry[];
  }
}

export function gtmContainerId(): string | null {
  const id = process.env.NEXT_PUBLIC_GTM_ID;
  return typeof id === 'string' && id.trim() !== '' ? id.trim() : null;
}

export function analyticsEnabled(): boolean {
  return typeof window !== 'undefined' && gtmContainerId() !== null;
}

function queue(): DataLayerEntry[] | null {
  if (typeof window === 'undefined') return null;
  if (!Array.isArray(window.dataLayer)) window.dataLayer = [];
  return window.dataLayer;
}

export function pushEvent(event: string, payload: DataLayerEntry = {}): void {
  if (!analyticsEnabled()) return;
  const dl = queue();
  if (!dl) return;
  try {
    if ('ecommerce' in payload) dl.push({ ecommerce: null });
    dl.push({ event, ...payload });
  } catch {
  }
}

const ONCE_PREFIX = 'lms:analytics:once:';

const memoryOnce = new Set<string>();

export function claimOnce(token: string): boolean {
  const key = `${ONCE_PREFIX}${token}`;
  if (memoryOnce.has(key)) return false;
  memoryOnce.add(key);

  if (typeof window === 'undefined') return false;
  try {
    if (window.localStorage.getItem(key) !== null) return false;
    window.localStorage.setItem(key, String(Date.now()));
    return true;
  } catch {
    return true;
  }
}

export function releaseOnce(token: string): void {
  const key = `${ONCE_PREFIX}${token}`;
  memoryOnce.delete(key);
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(key);
  } catch {
  }
}
