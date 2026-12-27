'use client';

import { useCallback, useSyncExternalStore } from 'react';
import { cartStore } from './store';
import type { AddItemResult, CartItem } from './types';

export interface UseCartResult {
  items: CartItem[];
  couponCode: string | null;
  isHydrated: boolean;
  isInCart: (type: CartItem['type'], id: string) => boolean;
  addItem: (item: CartItem) => AddItemResult;
  removeItem: (type: CartItem['type'], id: string) => void;
  clear: () => void;
  parkAllBut: (type: CartItem['type'], id: string) => void;
  setCoupon: (code: string | null) => void;
  getIdempotencyKey: () => string;
  resetIdempotencyKey: () => void;
}

export function useCart(): UseCartResult {
  const state = useSyncExternalStore(
    cartStore.subscribe,
    cartStore.getSnapshot,
    cartStore.getServerSnapshot,
  );

  const isInCart = useCallback(
    (type: CartItem['type'], id: string) => state.items.some((item) => item.type === type && item.id === id),
    [state],
  );
  const addItem = useCallback((item: CartItem): AddItemResult => cartStore.addItem(item), []);
  const removeItem = useCallback((type: CartItem['type'], id: string) => cartStore.removeItem(type, id), []);
  const clear = useCallback(() => cartStore.clear(), []);
  const parkAllBut = useCallback((type: CartItem['type'], id: string) => cartStore.parkAllBut(type, id), []);
  const setCoupon = useCallback((code: string | null) => cartStore.setCoupon(code), []);
  const getIdempotencyKey = useCallback(() => cartStore.getIdempotencyKey(), []);
  const resetIdempotencyKey = useCallback(() => cartStore.resetIdempotencyKey(), []);

  return {
    items: state.items,
    couponCode: state.couponCode,
    isHydrated: state.idempotencyKey !== '',
    isInCart,
    addItem,
    removeItem,
    clear,
    parkAllBut,
    setCoupon,
    getIdempotencyKey,
    resetIdempotencyKey,
  };
}
