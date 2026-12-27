'use client';

import { ImageOff, Loader2, RotateCw } from 'lucide-react';
import { useCallback, useState } from 'react';
import { Button } from '@/components/ui';
import { cn } from '@/lib/utils/cn';
import { certificateImageHref } from './utils';

interface CertificatePreviewProps {
  code: string;
  alt: string;
  className?: string;
  imageClassName?: string;
  sizes?: string;
}

export function CertificatePreview({
  code,
  alt,
  className,
  imageClassName,
  sizes = '100vw',
}: CertificatePreviewProps) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const src = `${certificateImageHref(code)}?attempt=${attempt}`;
  const observeImage = useCallback((image: HTMLImageElement | null) => {
    if (!image?.complete) return;
    setState(image.naturalWidth > 0 ? 'ready' : 'error');
  }, []);

  return (
    <div className={cn('relative overflow-hidden bg-surface', className)}>
      {state === 'loading' && (
        <div className="absolute inset-0 z-10 flex items-center justify-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" aria-hidden />
          جارٍ تحميل الشهادة…
        </div>
      )}

      {state === 'error' ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-4 text-center text-sm text-muted-foreground">
          <ImageOff className="size-7" aria-hidden />
          <span>تعذّر تحميل معاينة الشهادة.</span>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => {
              setState('loading');
              setAttempt((value) => value + 1);
            }}
          >
            <RotateCw aria-hidden />
            إعادة المحاولة
          </Button>
        </div>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={attempt}
          ref={observeImage}
          src={src}
          alt={alt}
          sizes={sizes}
          className={cn(
            'absolute inset-0 size-full object-contain transition-opacity',
            state === 'ready' ? 'opacity-100' : 'opacity-0',
            imageClassName,
          )}
          onLoad={() => setState('ready')}
          onError={() => setState('error')}
        />
      )}
    </div>
  );
}
