import { Award, ChevronLeft, ShieldCheck } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui';
import { cn } from '@/lib/utils/cn';

export interface EmptyCertificatesStateProps {
  className?: string;
}

export function EmptyCertificatesState({ className }: EmptyCertificatesStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center gap-6 rounded-3xl border border-border bg-card px-6 py-12 text-center',
        className,
      )}
    >
      <div className="relative flex size-24 items-center justify-center rounded-full bg-surface-2">
        <span
          aria-hidden
          className="absolute inset-2 rounded-full border-2 border-dashed border-border-hover"
        />
        <Award className="size-10 text-primary" aria-hidden />
      </div>

      <div className="flex max-w-md flex-col gap-2">
        <h2 className="text-xl font-bold text-section-title sm:text-2xl">
          لا توجد شهادات بعد
        </h2>
        <p className="text-muted-foreground">
          أكمل دورة بالكامل لتحصل على أول شهادة لك. ستظهر هنا جاهزة للتنزيل والمشاركة.
        </p>
      </div>

      <Button asChild size="md" className="px-8">
        <Link href="/profile/courses">
          تابِع دوراتي
          <ChevronLeft className="size-5" aria-hidden />
        </Link>
      </Button>

      <p className="flex flex-wrap items-center justify-center gap-1.5 text-sm text-muted-foreground">
        <ShieldCheck className="size-4 shrink-0 text-info" aria-hidden />
        تريد التأكد من شهادة شخص آخر؟
        <Link href="/verify" className="font-medium text-primary underline-offset-4 hover:underline">
          صفحة التحقق العامة
        </Link>
      </p>
    </div>
  );
}
