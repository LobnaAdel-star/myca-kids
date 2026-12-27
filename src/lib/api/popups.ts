import type { Http } from './http';
import { unwrap, type Raw } from './api';
import type {
  PopupDisplay,
  PopupEventType,
  PopupFrequency,
  PopupPeriod,
  PopupPosition,
  PopupSize,
  PopupStopAction,
  PopupTrigger,
  PublicPopup,
} from '@/components/popups/types';

const POSITIONS: readonly PopupPosition[] = ['center', 'bottom_right', 'bottom_left', 'top_bar', 'fullscreen'];
const SIZES: readonly PopupSize[] = ['sm', 'md', 'lg'];
const TRIGGERS: readonly PopupTrigger[] = ['on_load', 'delay', 'scroll', 'exit_intent'];
const PERIODS: readonly PopupPeriod[] = ['session', 'day', 'week', 'ever'];
const STOPS: readonly PopupStopAction[] = ['dismiss', 'submit', 'cta'];

function pick<T extends string>(v: unknown, allowed: readonly T[], fallback: T): T {
  return typeof v === 'string' && (allowed as readonly string[]).includes(v) ? (v as T) : fallback;
}

function int(v: unknown, fallback: number): number {
  const n = typeof v === 'string' && v.trim() !== '' ? Number(v) : v;
  return typeof n === 'number' && Number.isFinite(n) ? Math.trunc(n) : fallback;
}

function text(v: unknown): string | null {
  return typeof v === 'string' && v.trim() !== '' ? v : null;
}

function obj(v: unknown): Raw {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as Raw) : {};
}

function mapDisplay(v: unknown): PopupDisplay {
  const r = obj(v);
  return {
    position: pick(r.position, POSITIONS, 'center'),
    size: pick(r.size, SIZES, 'md'),
    overlay: r.overlay !== false,
    closeOnOverlay: r.close_on_overlay !== false,
    trigger: pick(r.trigger, TRIGGERS, 'on_load'),
    delaySeconds: Math.max(0, int(r.delay_seconds, 0)),
    scrollPercent: Math.min(100, Math.max(0, int(r.scroll_percent, 50))),
  };
}

function mapFrequency(v: unknown): PopupFrequency {
  const r = obj(v);
  return {
    maxViews: Math.max(0, int(r.max_views, 1)),
    period: pick(r.period, PERIODS, 'day'),
    minIntervalMinutes: Math.max(0, int(r.min_interval_minutes, 0)),
    stopAfter: Array.isArray(r.stop_after)
      ? r.stop_after.filter((s: unknown): s is PopupStopAction =>
          (STOPS as readonly unknown[]).includes(s),
        )
      : [],
  };
}

export function mapPublicPopup(r: Raw): PublicPopup | null {
  const id = int(r.id, 0);
  if (id <= 0) return null;
  const cta = obj(r.cta);
  const formRaw = obj(r.form);
  const formId = int(formRaw.id, 0);
  const contentType = r.content_type === 'form' ? 'form' : 'html';
  const form =
    formId > 0
      ? {
          id: formId,
          displayMode: formRaw.display_mode === 'multi_step' ? ('multi_step' as const) : ('single' as const),
        }
      : null;
  if (contentType === 'form' && !form) return null;
  return {
    id,
    version: int(r.version, 0),
    title: text(r.title),
    contentType,
    html: text(r.html),
    imageUrl: text(r.image_url),
    cta: text(cta.url) ? { label: text(cta.label) ?? '', url: cta.url as string } : null,
    form,
    display: mapDisplay(r.display),
    frequency: mapFrequency(r.frequency),
  };
}

export interface ActivePopupsQuery {
  path: string;
  device: string;
  locale: string;
}

export async function getActivePopups(http: Http, query: ActivePopupsQuery): Promise<PublicPopup[]> {
  const body = await http<Raw>('GET', '/popups/active', { query: { ...query } });
  const data = unwrap<Raw[]>(body, 'Popups');
  if (!Array.isArray(data)) return [];
  return data.flatMap((item) => {
    const mapped = mapPublicPopup(item);
    return mapped ? [mapped] : [];
  });
}

export async function sendPopupEvent(
  http: Http,
  popupId: number,
  type: PopupEventType,
  path: string,
): Promise<void> {
  await http<void>('POST', `/popups/${popupId}/events`, { body: { type, path } });
}
