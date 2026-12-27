type JourneyStore = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export const POPUP_FREE_JOURNEY_KEY = 'popups:free-journey';
export const POPUP_FREE_JOURNEY_TTL_MS = 24 * 60 * 60 * 1000;

const JOURNEY_STEP =
  /^\/(kids\/(login|register|verify-email|forgot-password|reset-password|enroll)|cart|checkout|login|register|verify-email|forgot-password|reset-password)(\/|$)/;

interface Journey {
  bootcamp: string;
  startedAt: number;
}

export function isJourneyStep(path: string): boolean {
  return JOURNEY_STEP.test(path);
}

function parseJourney(raw: string | null): Journey | null {
  if (!raw) return null;
  try {
    const { bootcamp, startedAt } = JSON.parse(raw) as Record<string, unknown>;
    return typeof bootcamp === 'string' && bootcamp !== '' && typeof startedAt === 'number' ? { bootcamp, startedAt } : null;
  } catch {
    return null;
  }
}

function isFresh(journey: Journey, now: number): boolean {
  const age = now - journey.startedAt;
  return age >= 0 && age < POPUP_FREE_JOURNEY_TTL_MS;
}

export function beginPopupFreeJourney(store: JourneyStore | null, bootcamp: string, now: number = Date.now()): void {
  try {
    store?.setItem(POPUP_FREE_JOURNEY_KEY, JSON.stringify({ bootcamp, startedAt: now }));
  } catch {
    return;
  }
}

/**
 * Whether a popup must stay closed on this path. The journey only starts when a visitor begins a
 * bootcamp registration, so it never covered someone who opens the sign-in or checkout step
 * directly, and a dialog over those fields is in the way of the thing they came to do. The kids
 * site has its own sign-in, reset and enrolment steps and needs the same cover.
 */
export function popupBlocked(store: JourneyStore | null, path: string, now: number = Date.now()): boolean {
  return isJourneyStep(path) || insidePopupFreeJourney(store, path, now);
}

export function insidePopupFreeJourney(store: JourneyStore | null, path: string, now: number = Date.now()): boolean {
  try {
    if (!store) return false;
    const journey = parseJourney(store.getItem(POPUP_FREE_JOURNEY_KEY));
    if (journey && isJourneyStep(path) && isFresh(journey, now)) return true;
    store.removeItem(POPUP_FREE_JOURNEY_KEY);
    return false;
  } catch {
    return false;
  }
}
