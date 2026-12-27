'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { useCart, type CartItem } from '@/lib/cart';

export interface CartPrefillProps {
  items: CartItem[];
  couponCode: string | null;
}

export function CartPrefill({ items, couponCode }: CartPrefillProps) {
  const cart = useCart();
  const router = useRouter();
  const applied = useRef(false);

  useEffect(() => {
    if (!cart.isHydrated || applied.current) return;
    applied.current = true;
    for (const item of items) cart.addItem(item);
    if (couponCode) cart.setCoupon(couponCode);
    router.replace('/cart', { scroll: false });
  }, [cart, items, couponCode, router]);

  return null;
}
