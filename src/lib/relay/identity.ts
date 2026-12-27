export const RELAY_IDENTITY_PATH = '/api/bff/relay-identity';

const REFRESH_LEAD_SECONDS = 30;
const MIN_REFRESH_DELAY_MS = 60_000;

export interface RelayIdentityPayload {
  userId: string;
  email: string;
  name: string;
  timestamp: number;
  signature: string;
  accessToken: string;
  expiresAt: number;
}

export interface RelayIdentifyArgs {
  userId: string;
  email: string;
  name: string;
  timestamp: number;
  signature: string;
  tokens: { accessToken: string };
  tokensExpiresAt: number;
}

type RelayCommand = (command: string, args?: unknown) => void;
type RelayQueue = RelayCommand & { q?: [string, unknown][]; loaded?: boolean };

declare global {
  interface Window {
    Relay?: RelayQueue;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export function parseRelayIdentity(value: unknown): RelayIdentityPayload | null {
  if (!isRecord(value)) return null;
  const { userId, email, name, timestamp, signature, accessToken, expiresAt } = value;
  if (
    typeof userId !== 'string' ||
    typeof email !== 'string' ||
    typeof name !== 'string' ||
    typeof timestamp !== 'number' ||
    typeof signature !== 'string' ||
    typeof accessToken !== 'string' ||
    typeof expiresAt !== 'number'
  ) {
    return null;
  }
  return { userId, email, name, timestamp, signature, accessToken, expiresAt };
}

export function identifyArgs(identity: RelayIdentityPayload): RelayIdentifyArgs {
  return {
    userId: identity.userId,
    email: identity.email,
    name: identity.name,
    timestamp: identity.timestamp,
    signature: identity.signature,
    tokens: { accessToken: identity.accessToken },
    tokensExpiresAt: identity.expiresAt,
  };
}

export function refreshDelayMs(expiresAt: number, nowMs: number): number {
  return Math.max(MIN_REFRESH_DELAY_MS, (expiresAt - REFRESH_LEAD_SECONDS) * 1000 - nowMs);
}

const UNAVAILABLE_KEY = 'relay-identity-unavailable-at';

// The API answers 503 while the chat assistant has no shared secret, which is a deployment state
// a deploy fixes rather than a failure a retry can fix. Asking again on every page load is what
// this stops; the timestamp keeps that from becoming permanent, because a tab can outlive the
// setting being filled in and sessionStorage survives a reload.
const UNAVAILABLE_TTL_MS = 10 * 60 * 1000;

export function relayIdentityUnavailable(
  storage: Pick<Storage, 'getItem'>,
  nowMs: number,
  ttlMs: number = UNAVAILABLE_TTL_MS,
): boolean {
  try {
    const stampedAt = Number(storage.getItem(UNAVAILABLE_KEY));
    return Number.isFinite(stampedAt) && stampedAt > 0 && nowMs - stampedAt < ttlMs;
  } catch {
    return false;
  }
}

function markUnavailable(storage: Pick<Storage, 'setItem'>, nowMs: number): void {
  try {
    storage.setItem(UNAVAILABLE_KEY, String(nowMs));
  } catch {
    // A browser that refuses storage costs one request per page load, which is where this started.
  }
}

function sessionStorageOrNull(): Storage | null {
  try {
    return typeof sessionStorage === 'undefined' ? null : sessionStorage;
  } catch {
    return null;
  }
}

export async function fetchRelayIdentity(nowMs: number = Date.now()): Promise<RelayIdentityPayload | null> {
  const storage = sessionStorageOrNull();
  if (storage && relayIdentityUnavailable(storage, nowMs)) return null;

  try {
    const response = await fetch(RELAY_IDENTITY_PATH, { credentials: 'same-origin', cache: 'no-store' });

    if (response.status === 503) {
      if (storage) markUnavailable(storage, nowMs);
      return null;
    }

    return response.ok ? parseRelayIdentity(await response.json()) : null;
  } catch {
    return null;
  }
}

/**
 * Sends a command to the Relay widget. Before its script has loaded (it is injected late on
 * landing pages) the command waits in the same queue the widget drains when it starts.
 */
export function sendToRelay(command: string, args?: unknown): void {
  const relay: RelayQueue =
    window.Relay ??
    ((queued, queuedArgs) => {
      (relay.q ??= []).push([queued, queuedArgs]);
    });
  window.Relay = relay;
  relay(command, args);
}

export type RelayLauncherConfig = { launcher?: { position?: unknown }; dir?: unknown };

/**
 * The side the widget draws its launcher on, from the `config` its frame posts: the widget's
 * own rule, which mirrors the configured position for right-to-left locales.
 */
export function relayDrawnSide(config: RelayLauncherConfig): 'right' | 'left' | null {
  const position = config.launcher?.position;
  if ((position !== 'right' && position !== 'left') || (config.dir !== 'rtl' && config.dir !== 'ltr')) return null;
  return (position === 'right') === (config.dir === 'ltr') ? 'right' : 'left';
}

export function identifyWithRelay(identity: RelayIdentityPayload): void {
  sendToRelay('identify', identifyArgs(identity));
}
