const IMMEDIATE_TRACKER_PREFIXES = ['/checkout', '/cart', '/app/return', '/consultation'];

export function shouldDeferTrackers(pathname: string | null | undefined): boolean {
  if (typeof pathname !== 'string') return true;
  return !IMMEDIATE_TRACKER_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}
