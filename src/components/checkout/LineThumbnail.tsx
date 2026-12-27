'use client';

import { GraduationCap } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/utils/cn';

export function LineThumbnail({
  src,
  alt,
  className,
}: {
  src: string | null | undefined;
  alt: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(src) && !failed;

  return (
    <div
      className={cn(
        'relative flex aspect-video shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-gradient-to-br from-brand-100 to-brand-300',
        className,
      )}
    >
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element -- asset host is dynamic; no next/image loader configured for it.
        <img
          src={src as string}
          alt={alt}
          className="size-full object-cover"
          loading="lazy"
          onError={() => setFailed(true)}
        />
      ) : (
        <GraduationCap className="size-6 text-brand-700/70" aria-hidden />
      )}
    </div>
  );
}
