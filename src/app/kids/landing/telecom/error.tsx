'use client';

import Link from 'next/link';
import { kidsPath } from '@/lib/kids/routing';

export default function TelecomLandingError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div
      data-landing-page
      className="flex min-h-screen flex-1 flex-col items-center justify-center gap-4 bg-[var(--neutral-50)] px-6 text-center"
    >
      <h1 className="text-2xl font-extrabold text-[var(--neutral-950)]">
        حدث خطأ غير متوقع أثناء تحميل الصفحة
      </h1>
      <p className="max-w-md text-sm text-muted-foreground">
        يمكنك المحاولة مرة أخرى الآن أو العودة إلى الصفحة الرئيسية.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <button
          type="button"
          onClick={reset}
          className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-[var(--accent-500)] px-6 text-sm font-bold text-[var(--neutral-950)] hover:bg-[var(--accent-600)]"
        >
          حاول مرة أخرى
        </button>
        <Link
          href={kidsPath('')}
          className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-[var(--brand-200)] px-6 text-sm font-bold text-[var(--neutral-950)] hover:bg-[var(--brand-300)]"
        >
          العودة للرئيسية
        </Link>
      </div>
    </div>
  );
}
