export type ClientActionType = 'show_message' | 'show_html' | 'download' | 'open_url' | 'redirect';

export interface SafeClientAction {
  type: ClientActionType;
  title?: string;
  message?: string;
  html?: string;
  url?: string;
  filename?: string;
  target?: '_blank' | '_self' | '_parent' | '_top';
  delayMs?: number;
}

const ACTION_ORDER: Record<ClientActionType, number> = {
  show_message: 0,
  show_html: 0,
  download: 1,
  open_url: 2,
  redirect: 3,
};

const SAFE_SCHEMES = new Set(['http', 'https']);

export function isSafeActionUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const url = value.trim();
  if (!url) return false;
  if (/[\u0000-\u001f\u007f\\]/.test(url)) return false;
  const scheme = url.match(/^([a-zA-Z][a-zA-Z0-9+.-]*):/);
  if (scheme) return SAFE_SCHEMES.has(scheme[1].toLowerCase());
  return url.startsWith('/') && !url.startsWith('//');
}

function text(value: unknown): string | undefined {
  return typeof value === 'string' && value !== '' ? value : undefined;
}

function positiveDelay(value: unknown): number | undefined {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return undefined;
  return Math.min(60_000, Math.round(value));
}

function targetOf(value: unknown): SafeClientAction['target'] | undefined {
  if (value === '_blank' || value === '_self' || value === '_parent' || value === '_top') {
    return value;
  }
  return undefined;
}

export function safeClientActions(input: unknown): SafeClientAction[] {
  if (!Array.isArray(input)) return [];
  const out: SafeClientAction[] = [];
  for (const item of input) {
    if (!item || typeof item !== 'object') continue;
    const raw = item as Record<string, unknown>;
    const type = raw.type;

    if (type === 'show_message') {
      out.push({ type, title: text(raw.title), message: text(raw.message) });
      continue;
    }
    if (type === 'show_html') {
      const html = text(raw.html);
      if (html) out.push({ type, html });
      continue;
    }
    if (type === 'download') {
      const url = text(raw.url);
      if (!url || !isSafeActionUrl(url)) continue;
      out.push({ type, url, filename: text(raw.filename) });
      continue;
    }
    if (type === 'open_url') {
      const url = text(raw.url);
      if (!url || !isSafeActionUrl(url)) continue;
      out.push({ type, url, target: targetOf(raw.target) });
      continue;
    }
    if (type === 'redirect') {
      const url = text(raw.url);
      if (!url || !isSafeActionUrl(url)) continue;
      out.push({ type, url, delayMs: positiveDelay(raw.delay_ms) });
      continue;
    }
  }
  return out.sort((a, b) => ACTION_ORDER[a.type] - ACTION_ORDER[b.type]);
}
