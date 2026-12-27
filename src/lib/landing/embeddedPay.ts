/**
 * These standalone bootcamp landings show /landing-pay/<slug> in a frame in place of their form.
 * The frame reports its height to the page, and anything that leaves the step (the order page,
 * a hosted payment page) opens in the whole tab, not inside the frame.
 */
export const EMBEDDED_PAY_SLUGS = ['cyber-security-bootcamp', 'intensive-network-engineer-bootcamp'] as const;

export const EMBEDDED_PAY_HEIGHT_MESSAGE = 'myca:pay-height';

export const embedsPayStep = (slug: string): boolean => EMBEDDED_PAY_SLUGS.some((known) => known === slug);

/** True inside a frame of this same site (the only place /landing-pay is allowed to load). */
export function inSiteFrame(): boolean {
  if (typeof window === 'undefined' || window.top === window.self) return false;
  try {
    return window.top?.location.origin === window.location.origin;
  } catch {
    return false;
  }
}

/** Opens a URL in the whole tab when inside the site's frame; returns false when not framed. */
export function openInWholeTab(url: string): boolean {
  if (!inSiteFrame()) return false;
  window.top?.location.assign(url);
  return true;
}
