import type { PopupDevice } from './types';

export const MOBILE_MAX_WIDTH = 767;

export function detectDevice(width: number): PopupDevice {
  return width <= MOBILE_MAX_WIDTH ? 'mobile' : 'desktop';
}

export function normalizePath(pathname: string | null | undefined): string {
  const path = (pathname ?? '/').split('?')[0].split('#')[0];
  if (!path.startsWith('/')) return `/${path}`;
  if (path.length > 1 && path.endsWith('/')) return path.slice(0, -1);
  return path;
}

export function scrollProgress(scrollTop: number, scrollHeight: number, viewport: number): number {
  const scrollable = scrollHeight - viewport;
  if (scrollable <= 0) return 100;
  return Math.min(100, Math.max(0, (scrollTop / scrollable) * 100));
}

export function triggerDelayMs(trigger: string, delaySeconds: number): number {
  if (trigger === 'on_load') return 0;
  return Math.max(0, delaySeconds) * 1000;
}
