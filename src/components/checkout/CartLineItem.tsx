'use client';

import { PlayCircle, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { Button, IconButton } from '@/components/ui';
import type { QuoteItem } from '@/lib/api';
import { useCart } from '@/lib/cart';
import type { CartItem } from '@/lib/cart';
import { LineThumbnail } from './LineThumbnail';
import { WITHIN_TOTAL_LABEL } from './currencyDisplay';
import { isPurchasable, statusNote, statusShort } from './quoteStatus';

export function CartLineItem({
  item,
  line,
  converted = false,
  convertedPrice = null,
  onRemove,
}: {
  item: CartItem;
  line?: QuoteItem;
  converted?: boolean;
  convertedPrice?: string | null;
  onRemove?: () => void;
}) {
  const cart = useCart();

  const short = statusShort(line);
  const note = statusNote(line);
  const priceOrStatus =
    short ??
    (isPurchasable(line)
      ? line.type === 'bundle'
        ? WITHIN_TOTAL_LABEL
        : converted
          ? (convertedPrice ?? WITHIN_TOTAL_LABEL)
          : line.priceFormatted
      : null);

  return (
    <div className="flex gap-4 py-4">
      <LineThumbnail src={item.thumbnailUrl} alt={item.title} className="w-20 min-[22.5rem]:w-28 sm:w-36" />

      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-1">
            <Link
              href={`/${item.type === 'bundle' ? 'bundles' : item.type === 'bootcamp' ? 'bootcamps' : 'courses'}/${encodeURIComponent(item.slug || String(item.id))}`}
              className="line-clamp-2 text-sm font-semibold text-foreground underline-offset-4 hover:underline"
            >
              {item.title}
            </Link>
            {note && <p className="text-xs text-muted-foreground">{note}</p>}
            {item.type === 'bootcamp' && line?.snapshot && <p className="text-xs text-muted-foreground">{line.snapshot.startDate ?? 'الموعد غير محدد'}{line.snapshot.locations?.length ? ` · ${line.snapshot.locations.join('، ')}` : ''}</p>}
          </div>

          <p className="shrink-0 whitespace-nowrap text-sm font-semibold text-foreground">
            {priceOrStatus === null ? (
              <span key="pending" aria-hidden className="inline-block h-4 w-20 rounded bg-surface-2" />
            ) : (
              <span key="price">{priceOrStatus}</span>
            )}
          </p>
        </div>

        <div className="mt-auto flex items-center justify-end gap-3">
          {item.type === 'course' && line?.status === 'already_owned' && (
            <Button asChild variant="ghost" size="sm">
              <Link href={`/learn/${encodeURIComponent(item.slug || String(item.id))}`}>
                <PlayCircle className="size-4" aria-hidden />
                انتقل إلى الدورة
              </Link>
            </Button>
          )}

          {item.type === 'course' && line?.status === 'free' && (
            <Button asChild variant="ghost" size="sm">
              <Link href={`/courses/${item.slug}`}>سجّل فيها مجاناً</Link>
            </Button>
          )}

          <IconButton
            variant="ghost"
            size="sm"
            aria-label={`إزالة ${item.title} من السلة`}
            onClick={() => {
              onRemove?.();
              cart.removeItem(item.type, String(item.id));
            }}
            className="text-muted-foreground hover:text-danger max-md:size-11"
          >
            <Trash2 className="size-4" aria-hidden />
          </IconButton>
        </div>
      </div>
    </div>
  );
}
