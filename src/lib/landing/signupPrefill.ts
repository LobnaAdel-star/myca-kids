import type { LeadAcknowledgement } from './registration';

export type SessionStore = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export interface SignupPrefill {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
}

export const SIGNUP_PREFILL_KEY = 'mca.signup-prefill.v1';
export const REGISTRATION_ACK_KEY = 'mca.registration-ack.v1';
export const LEAD_SAVED_KEY = 'mca.registration-lead.v1';
export const TRACE_TTL_MS = 30 * 60 * 1000;
export const TRACE_MAX_BYTES = 1024;

const VERSION = 1;
const ACKNOWLEDGEMENTS: readonly LeadAcknowledgement[] = ['received', 'already_received'];

type Entry = Record<string, unknown>;

function remove(store: SessionStore | null, key: string): void {
  if (!store) return;
  try {
    store.removeItem(key);
  } catch {
    return;
  }
}

function read(store: SessionStore | null, key: string, now: number): Entry | null {
  if (!store) return null;
  let raw: string | null;
  try {
    raw = store.getItem(key);
  } catch {
    return null;
  }
  if (!raw) return null;
  let entry: unknown;
  try {
    entry = JSON.parse(raw);
  } catch {
    entry = null;
  }
  const valid =
    entry !== null &&
    typeof entry === 'object' &&
    (entry as Entry).v === VERSION &&
    typeof (entry as Entry).exp === 'number' &&
    ((entry as Entry).exp as number) > now;
  if (!valid) {
    remove(store, key);
    return null;
  }
  return entry as Entry;
}

function write(store: SessionStore | null, key: string, fields: Entry, now: number): boolean {
  if (!store) return false;
  const json = JSON.stringify({ v: VERSION, ...fields, exp: now + TRACE_TTL_MS });
  if (new TextEncoder().encode(json).length > TRACE_MAX_BYTES) return false;
  try {
    store.setItem(key, json);
    return true;
  } catch {
    return false;
  }
}

function text(value: unknown): string | null {
  return typeof value === 'string' ? value : null;
}

export function sessionStore(): SessionStore | null {
  try {
    return typeof window === 'undefined' ? null : window.sessionStorage;
  } catch {
    return null;
  }
}

export function writeSignupPrefill(store: SessionStore | null, prefill: SignupPrefill, now: number = Date.now()): boolean {
  return write(store, SIGNUP_PREFILL_KEY, { ...prefill }, now);
}

export function readSignupPrefill(store: SessionStore | null, now: number = Date.now()): SignupPrefill | null {
  const entry = read(store, SIGNUP_PREFILL_KEY, now);
  if (!entry) return null;
  const firstName = text(entry.firstName);
  const lastName = text(entry.lastName);
  const email = text(entry.email);
  const phone = text(entry.phone);
  if (firstName === null || lastName === null || email === null || phone === null) {
    remove(store, SIGNUP_PREFILL_KEY);
    return null;
  }
  return { firstName, lastName, email, phone };
}

export function clearSignupPrefill(store: SessionStore | null): void {
  remove(store, SIGNUP_PREFILL_KEY);
}

export function writeRegistrationAck(store: SessionStore | null, ack: LeadAcknowledgement, now: number = Date.now(), kind: 'bootcamp' | 'course' = 'bootcamp'): boolean {
  return write(store, REGISTRATION_ACK_KEY, { ack, kind }, now);
}

export function readRegistrationAck(store: SessionStore | null, now: number = Date.now()): LeadAcknowledgement | null {
  const ack = read(store, REGISTRATION_ACK_KEY, now)?.ack;
  return ACKNOWLEDGEMENTS.find((known) => known === ack) ?? null;
}

export function readRegistrationAckKind(store: SessionStore | null): 'bootcamp' | 'course' {
  return read(store, REGISTRATION_ACK_KEY, Date.now())?.kind === 'course' ? 'course' : 'bootcamp';
}

export function clearRegistrationAck(store: SessionStore | null): void {
  remove(store, REGISTRATION_ACK_KEY);
}

export function markLeadSaved(store: SessionStore | null, slug: string, now: number = Date.now()): boolean {
  return write(store, LEAD_SAVED_KEY, { slug }, now);
}

export function hasLeadSaved(store: SessionStore | null, slug: string, now: number = Date.now()): boolean {
  return read(store, LEAD_SAVED_KEY, now)?.slug === slug;
}

export function clearLeadSaved(store: SessionStore | null): void {
  remove(store, LEAD_SAVED_KEY);
}

export function clearRegistrationTraces(store: SessionStore | null): void {
  clearSignupPrefill(store);
  clearRegistrationAck(store);
  clearLeadSaved(store);
}
