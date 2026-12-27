'use client';

import { ChevronLeft, RotateCw } from 'lucide-react';
import { usePlayerContext } from './context';

export function CourseFinished({
  onViewCertificate,
}: {
  onViewCertificate: () => void;
}) {
  const { isGraduated, refresh, isRefreshing, labels } = usePlayerContext();

  return (
    <div className="flex flex-col items-center gap-4 rounded-2xl border border-brand-500/20 bg-secondary/5 p-6 text-center shadow-sm">
      <span className="text-4xl" aria-hidden>
        🎉
      </span>
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-bold text-brand-700 sm:text-xl">
          {isGraduated ? labels.finished.graduated : labels.finished.finished}
        </h2>
        <p className="mx-auto max-w-md text-sm text-muted-foreground">
          {isGraduated ? labels.finished.certificateReady : labels.finished.certificatePending}
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3">
        {isGraduated ? (
          <button
            type="button"
            onClick={onViewCertificate}
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-brand-500 px-6 text-sm font-medium text-white transition-colors hover:bg-brand-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            <ChevronLeft className="size-5" aria-hidden />
            {labels.finished.downloadCertificate}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => void refresh()}
            disabled={isRefreshing}
            aria-busy={isRefreshing}
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-brand-500 px-6 text-sm font-medium text-white transition-colors hover:bg-brand-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-60"
          >
            <RotateCw className="size-4" aria-hidden />
            {isRefreshing ? labels.finished.refreshing : labels.finished.refresh}
          </button>
        )}
      </div>
    </div>
  );
}
