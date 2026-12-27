'use client';

import { useEffect, useMemo, useState } from 'react';
import { keepPreviousData, useQuery, type UseQueryResult } from '@tanstack/react-query';
import {
  checkTabbyEligibility,
  getDisplayCurrencies,
  getPaidOrder,
  getPaymentGateways,
  previewCart,
  type CartQuote,
  type DisplayCurrencyList,
  type GatewayName,
  type ID,
  type PaidOrder,
  type PaymentMethodList,
  type TabbyEligibility,
} from '@/lib/api';
import { clientHttp } from '@/lib/api/http';
import type { CartItem } from '@/lib/cart';

export const paymentKeys = {
  gateways: () => ['payments', 'gateways'] as const,
  currencies: () => ['payments', 'currencies'] as const,
  preview: (
    items: Array<Pick<CartItem, 'type' | 'id'>>,
    coupon: string | null,
    gateway: GatewayName | null,
    currency: string | null,
  ) =>
    [
      'payments',
      'preview',
      items.map((item) => `${item.type}:${item.id}`).sort(),
      coupon ?? null,
      gateway ?? null,
      currency ?? null,
    ] as const,
  order: (orderId: ID) => ['payments', 'order', String(orderId)] as const,
};

export function usePaymentGateways(enabled = true): UseQueryResult<PaymentMethodList> {
  return useQuery({
    queryKey: paymentKeys.gateways(),
    queryFn: () => getPaymentGateways(clientHttp),
    enabled,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });
}

interface TabbyEligibilityOptions {
  currency: string | null;
  gateway: GatewayName | null;
  phone: string | null;
  enabled: boolean;
}

export function useTabbyEligibility(
  cartItems: CartItem[],
  couponCode: string | null,
  { currency, gateway, phone, enabled }: TabbyEligibilityOptions,
): UseQueryResult<TabbyEligibility> {
  const lines = cartItems.map((item) => `${item.type}:${item.id}`).sort();
  const idsOf = (type: CartItem['type']) => cartItems.filter((item) => item.type === type).map((item) => item.id);

  return useQuery({
    queryKey: ['payments', 'tabby-eligibility', lines, couponCode ?? null, currency ?? null, gateway, phone ?? null] as const,
    queryFn: () =>
      checkTabbyEligibility(clientHttp, {
        courseIds: idsOf('course'),
        bundleIds: idsOf('bundle'),
        bootcampIds: idsOf('bootcamp'),
        couponCode,
        currency,
        gateway,
        phone,
      }),
    enabled: enabled && gateway !== null && lines.length > 0,
    staleTime: 5 * 60 * 1000,
    retry: false,
  });
}

export function useDisplayCurrencies(): UseQueryResult<DisplayCurrencyList> {
  return useQuery({
    queryKey: paymentKeys.currencies(),
    queryFn: () => getDisplayCurrencies(clientHttp),
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });
}

export interface UsePreviewOptions {
  gateway?: GatewayName | null;
  currency?: string | null;
  enabled?: boolean;
  debounceMs?: number;
}

function useSettledItems(
  cartItems: CartItem[],
  delayMs: number,
): { items: Array<Pick<CartItem, 'type' | 'id'>>; isSettling: boolean } {
  const signature = cartItems.map((item) => `${item.type}:${item.id}`).sort().join(',');
  const [settled, setSettled] = useState(signature);

  useEffect(() => {
    if (settled === signature) return;
    const wait = settled === '' ? 0 : delayMs;
    const timer = setTimeout(() => setSettled(signature), wait);
    return () => clearTimeout(timer);
  }, [signature, settled, delayMs]);

  const effective = delayMs <= 0 ? signature : settled;
  const items = useMemo<Array<Pick<CartItem, 'type' | 'id'>>>(() => effective === '' ? [] : effective.split(',').map((key) => { const [type, id] = key.split(':'); return { type: type === 'bundle' ? 'bundle' : type === 'bootcamp' ? 'bootcamp' : 'course', id }; }), [effective]);
  return { items, isSettling: effective !== signature };
}

export function useCartPreview(
  cartItems: CartItem[],
  couponCode: string | null,
  options: UsePreviewOptions = {},
): UseQueryResult<CartQuote | null> & { isSettling: boolean } {
  const { gateway = null, currency = null, enabled = true, debounceMs = 300 } = options;
  const { items: settledItems, isSettling } = useSettledItems(cartItems, debounceMs);
  const courseIds = settledItems.filter((item) => item.type === 'course').map((item) => item.id);
  const bundleIds = settledItems.filter((item) => item.type === 'bundle').map((item) => item.id);
  const bootcampIds = settledItems.filter((item) => item.type === 'bootcamp').map((item) => item.id);

  const query = useQuery({
    queryKey: paymentKeys.preview(settledItems, couponCode, gateway, currency),
    queryFn: async () =>
      settledItems.length === 0
        ? null
        : previewCart(clientHttp, { courseIds, bundleIds, bootcampIds, couponCode, gateway, currency }),
    enabled: enabled && settledItems.length > 0,
    staleTime: 0,
    refetchOnMount: 'always',
    retry: false,
    placeholderData: keepPreviousData,
  });

  return Object.assign(query, { isSettling });
}

const SETTLED: ReadonlySet<PaidOrder['status']> = new Set([
  'completed',
  'cancelled',
  'failed',
  'refunded',
]);

export function isSettled(order: PaidOrder | null | undefined): boolean {
  return !!order && SETTLED.has(order.status);
}

export function useOrderPoll(
  orderId: ID | null,
  options: { intervalMs?: number; budgetMs?: number } = {},
): UseQueryResult<PaidOrder> & { pollsExhausted: boolean } {
  const { intervalMs = 3000, budgetMs = 2 * 60 * 1000 } = options;

  const [expiredFor, setExpiredFor] = useState<string | null>(null);
  const expired = !!orderId && expiredFor === String(orderId);
  useEffect(() => {
    if (!orderId) return;
    const timer = setTimeout(() => setExpiredFor(String(orderId)), budgetMs);
    return () => clearTimeout(timer);
  }, [orderId, budgetMs]);

  const query = useQuery({
    queryKey: paymentKeys.order(orderId ?? ''),
    queryFn: () => getPaidOrder(clientHttp, orderId as ID),
    enabled: !!orderId,
    staleTime: 0,
    retry: 1,
    refetchInterval: (q) => (isSettled(q.state.data) || expired ? false : intervalMs),
  });

  return Object.assign(query, {
    pollsExhausted: expired && !isSettled(query.data),
  });
}
