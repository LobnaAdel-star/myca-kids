'use client';

import { Check, CreditCard, PlayCircle, ShoppingCart } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/components/ui';
import { trackAddToCart, trackViewItem, useTrackOnce } from '@/lib/analytics';
import { cn } from '@/lib/utils/cn';
import type { CourseSummary } from '@/lib/api';
import { MAX_CART_ITEMS, useCart } from '@/lib/cart';
import {
  ACADEMY_COURSE_DETAIL_LABELS,
  type CourseDetailLabels,
  fillTemplate,
} from '@/components/course/detail/labels';

export interface AddToCartButtonProps {
  course: CourseSummary;
  variant?: 'full' | 'compact';
  className?: string;
  labels?: CourseDetailLabels;
}

export function AddToCartButton({
  course,
  variant = 'full',
  className,
  labels = ACADEMY_COURSE_DETAIL_LABELS,
}: AddToCartButtonProps) {
  const cart = useCart();
  const router = useRouter();
  const [refusal, setRefusal] = useState<string | null>(null);
  const copy = labels.cart;

  const inCart = cart.isHydrated && cart.isInCart('course', String(course.id));

  useTrackOnce(variant === 'full' ? `view_item:${course.id}` : null, () =>
    trackViewItem(course),
  );

  function add(): boolean {
    const result = cart.addItem({
      type: 'course',
      id: String(course.id),
      slug: course.slug,
      title: course.title,
      thumbnailUrl: course.thumbnailUrl,
    });
    if (!result.ok && result.reason === 'cart_full') {
      setRefusal(fillTemplate(copy.cartFull, { count: MAX_CART_ITEMS }));
      return false;
    }
    setRefusal(null);
    if (result.ok) trackAddToCart(course);
    return true;
  }

  function buyNow() {
    if (add()) router.push('/checkout');
  }

  if (course.isEnrolled) {
    return (
      <Button asChild block size={variant === 'compact' ? 'md' : 'lg'} className={className}>
        <Link href={`/learn/${encodeURIComponent(course.slug || String(course.id))}`}>
          <PlayCircle className="size-4" aria-hidden />
          {copy.goToCourse}
        </Link>
      </Button>
    );
  }
  if (!course.isEnrollmentOpen) return null;

  if (inCart) {
    return (
      <div className={cn('flex flex-col gap-2', className)}>
        <Button asChild block size={variant === 'compact' ? 'md' : 'lg'}>
          <Link href="/cart">
            <Check className="size-4" aria-hidden />
            {copy.inCart}
          </Link>
        </Button>
        {variant === 'full' && (
          <Button
            type="button"
            variant="ghost"
            block
            onClick={() => cart.removeItem('course', String(course.id))}
          >
            {copy.removeFromCart}
          </Button>
        )}
      </div>
    );
  }

  if (variant === 'compact') {
    return (
      <div className={cn('flex flex-col gap-1', className)}>
        <Button type="button" block size="md" onClick={() => void add()}>
          <ShoppingCart className="size-4" aria-hidden />
          {copy.addToCart}
        </Button>
        {refusal && <p className="text-xs text-danger">{refusal}</p>}
      </div>
    );
  }

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <Button type="button" block size="lg" onClick={buyNow}>
        <CreditCard className="size-4" aria-hidden />
        {copy.buyNow}
      </Button>
      <Button type="button" variant="outline" block size="lg" onClick={() => void add()}>
        <ShoppingCart className="size-4" aria-hidden />
        {copy.addToCart}
      </Button>
      {refusal && <p className="text-sm text-danger">{refusal}</p>}
    </div>
  );
}
