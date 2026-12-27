const SAFE_HREF = /^(\/(?![\/\\])|#|https?:\/\/|mailto:|tel:)/;

const EXTERNAL_HREF = /^https?:\/\//;

export function safeHref(href: string | null | undefined): string | null {
  return typeof href === 'string' && SAFE_HREF.test(href) ? href : null;
}

export function isExternalHref(href: string): boolean {
  return EXTERNAL_HREF.test(href);
}
