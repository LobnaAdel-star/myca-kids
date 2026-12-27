'use client';

import { Check, Package, ShoppingCart } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { Button, Badge } from '@/components/ui';
import { bundleHref } from '@/lib/api/bundles';
import type { BundleSummary } from '@/lib/api/types';
import { Price } from '@/lib/currency';
import { MAX_CART_ITEMS, useCart } from '@/lib/cart';

export function BundleCard({ bundle }: { bundle: BundleSummary }) {
  const cart = useCart();
  const href = bundleHref(bundle);
  const inCart = cart.isHydrated && cart.isInCart('bundle', String(bundle.id));
  const add = () => cart.addItem({ type: 'bundle', id: String(bundle.id), slug: bundle.slug, title: bundle.title, thumbnailUrl: bundle.thumbnailUrl });

  if (!bundle.isAvailable) return <article className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm"><h2 className="text-lg font-bold text-foreground">{bundle.title}</h2><p className="text-center text-sm font-medium text-muted-foreground">غير متاحة حالياً</p></article>;

  return <article className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition-colors hover:border-border-hover">
    <div className="relative aspect-video bg-surface-2">
      {bundle.thumbnailUrl ? <Image src={bundle.thumbnailUrl} alt="" fill sizes="(min-width: 1024px) 25vw, 100vw" className="object-cover" /> : <Package className="absolute inset-0 m-auto size-12 text-muted-foreground" aria-hidden />}
      <Badge variant="info" className="absolute start-3 top-3">باقة</Badge>
    </div>
    <div className="flex flex-1 flex-col gap-3 p-4">
      <h2 className="line-clamp-2 text-lg font-bold text-foreground"><Link href={href} className="hover:underline">{bundle.title}</Link></h2>
      <p className="text-sm text-muted-foreground">{bundle.itemsCount.toLocaleString('ar-EG-u-nu-latn')} محتوى</p>
      <div className="mt-auto flex flex-col gap-3">
        <div className="flex items-baseline gap-2"><Price money={bundle.pricing.effectivePrice} className="text-lg font-bold text-primary" />{bundle.pricing.discountFlag && <Price money={bundle.pricing.price} freeLabel={null} showApproximate={false} className="text-sm text-muted-foreground line-through" />}</div>
        {inCart ? <Button asChild block><Link href="/cart"><Check className="size-4" />في سلّتك</Link></Button> : <Button type="button" block onClick={() => { const result = add(); if (!result.ok && result.reason === 'cart_full') return; }} disabled={cart.isHydrated && cart.items.length >= MAX_CART_ITEMS}><ShoppingCart className="size-4" />أضف إلى السلّة</Button>}
      </div>
    </div>
  </article>;
}
