'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { beginPopupFreeJourney } from './journey';

let holders = 0;
const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function change(delta: number): void {
  holders += delta;
  listeners.forEach((listener) => listener());
}

export function journeyStore(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
}

export function usePopupsSuppressed(): boolean {
  return useSyncExternalStore(subscribe, () => holders > 0, () => false);
}

export function PopupFreeBootcamp({ slug }: { slug: string }) {
  useEffect(() => {
    beginPopupFreeJourney(journeyStore(), slug);
    change(1);
    return () => change(-1);
  }, [slug]);
  return null;
}
