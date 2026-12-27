import type { PopupEventType, PopupFrequency, PopupPeriod, PopupState, PublicPopup } from './types';

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

const PERIOD_MS: Record<PopupPeriod, number | null> = {
  session: null,
  day: DAY,
  week: 7 * DAY,
  ever: null,
};

export function storageKey(popup: Pick<PublicPopup, 'id' | 'version'>): string {
  return `popup:${popup.id}:${popup.version}`;
}

export function emptyState(): PopupState {
  return { views: 0, windowStart: 0, lastShown: 0, stopped: false };
}

export function parseState(raw: string | null): PopupState {
  if (!raw) return emptyState();
  try {
    const value = JSON.parse(raw) as Partial<PopupState> | null;
    if (!value || typeof value !== 'object') return emptyState();
    const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : 0);
    return {
      views: num(value.views),
      windowStart: num(value.windowStart),
      lastShown: num(value.lastShown),
      stopped: value.stopped === true,
    };
  } catch {
    return emptyState();
  }
}

function windowExpired(frequency: PopupFrequency, state: PopupState, now: number): boolean {
  const span = PERIOD_MS[frequency.period];
  return span !== null && state.windowStart > 0 && now - state.windowStart >= span;
}

export function canShow(frequency: PopupFrequency, state: PopupState, now: number): boolean {
  if (state.stopped) return false;

  if (frequency.minIntervalMinutes > 0 && state.lastShown > 0) {
    if (now - state.lastShown < frequency.minIntervalMinutes * MINUTE) return false;
  }

  if (frequency.maxViews > 0) {
    const views = windowExpired(frequency, state, now) ? 0 : state.views;
    if (views >= frequency.maxViews) return false;
  }

  return true;
}

export function recordView(frequency: PopupFrequency, state: PopupState, now: number): PopupState {
  const views = windowExpired(frequency, state, now) ? 0 : state.views;
  return {
    views: views + 1,
    windowStart: views === 0 || state.windowStart === 0 ? now : state.windowStart,
    lastShown: now,
    stopped: state.stopped,
  };
}

const STOP_FOR_EVENT: Partial<Record<PopupEventType, 'dismiss' | 'submit' | 'cta'>> = {
  dismiss: 'dismiss',
  submit: 'submit',
  cta_click: 'cta',
};

export function recordAction(
  frequency: PopupFrequency,
  state: PopupState,
  type: PopupEventType,
): PopupState {
  const stop = STOP_FOR_EVENT[type];
  if (!stop || !frequency.stopAfter.includes(stop)) return state;
  return { ...state, stopped: true };
}

function storageFor(frequency: PopupFrequency): Storage | null {
  if (typeof window === 'undefined') return null;
  try {
    return frequency.period === 'session' ? window.sessionStorage : window.localStorage;
  } catch {
    return null;
  }
}

export function loadState(popup: PublicPopup): PopupState {
  const storage = storageFor(popup.frequency);
  return parseState(storage ? storage.getItem(storageKey(popup)) : null);
}

export function saveState(popup: PublicPopup, state: PopupState): void {
  const storage = storageFor(popup.frequency);
  if (!storage) return;
  try {
    storage.setItem(storageKey(popup), JSON.stringify(state));
  } catch {
    return;
  }
}

export function firstEligible(
  popups: readonly PublicPopup[],
  now: number,
  load: (popup: PublicPopup) => PopupState = loadState,
): PublicPopup | null {
  return popups.find((popup) => canShow(popup.frequency, load(popup), now)) ?? null;
}
