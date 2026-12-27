'use client';

import type { CheckoutSession } from '@/lib/api';

const PREFIX = 'checkout:session:';

export interface RememberedSession {
  orderId: string;
  provider: string;
  mode: CheckoutSession['mode'];
  environment: CheckoutSession['environment'];
  paymentRequired: boolean;
  amountFormatted: string;
  simulate: { path: string; headers: Record<string, string>; body: unknown } | null;
}

function simulateFrom(session: CheckoutSession): RememberedSession['simulate'] {
  if (session.environment !== 'test') return null;
  const raw = session.extra?.simulate;
  if (!raw || typeof raw !== 'object') return null;
  const sim = raw as Record<string, unknown>;
  const url = typeof sim.url === 'string' ? sim.url : '';
  const path = url.slice(url.indexOf('/webhooks/'));
  if (!path.startsWith('/webhooks/')) return null;
  return {
    path,
    headers: (sim.headers && typeof sim.headers === 'object'
      ? (sim.headers as Record<string, string>)
      : {}) as Record<string, string>,
    body: sim.body ?? null,
  };
}

export function rememberSession(session: CheckoutSession): void {
  if (typeof window === 'undefined') return;
  const value: RememberedSession = {
    orderId: String(session.orderId),
    provider: session.provider,
    mode: session.mode,
    environment: session.environment,
    paymentRequired: session.paymentRequired,
    amountFormatted: session.amountFormatted,
    simulate: simulateFrom(session),
  };
  try {
    window.sessionStorage.setItem(PREFIX + value.orderId, JSON.stringify(value));
    parsed.set(value.orderId, value);
  } catch {
  }
}

const parsed = new Map<string, RememberedSession | null>();

export function readSession(orderId: string | null): RememberedSession | null {
  if (!orderId || typeof window === 'undefined') return null;
  if (parsed.has(orderId)) return parsed.get(orderId) ?? null;
  let value: RememberedSession | null = null;
  try {
    const raw = window.sessionStorage.getItem(PREFIX + orderId);
    value = raw ? (JSON.parse(raw) as RememberedSession) : null;
  } catch {
    value = null;
  }
  parsed.set(orderId, value);
  return value;
}

export function subscribeSession(): () => void {
  return () => {};
}
