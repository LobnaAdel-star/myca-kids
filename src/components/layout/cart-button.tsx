'use client';

import { ShoppingCart } from 'lucide-react';
import Link from 'next/link';
import { useCart } from '@/lib/cart';
import { cn } from '@/lib/utils/cn';

export function CartButton({ className }: { className?: string }) {
  const cart = useCart();
  const count = cart.isHydrated ? cart.items.length : 0;

  return (
    <Link
      href="/cart"
      aria-label={`عربة التسوق${count > 0 ? ` – ${count}` : ' – فارغة'}`}
      className={cn(
        'relative inline-flex size-10 items-center justify-center rounded-full text-inherit transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
        className,
      )}
    >
      <ShoppingCart className="size-5" />
      {count > 0 && (
        <span className="absolute -end-0.5 -top-0.5 inline-flex min-w-5 items-center justify-center rounded-full bg-accent px-1 text-xs font-bold text-accent-foreground">
          {count > 99 ? '99+' : count}
        </span>
      )}
    </Link>
  );
}
