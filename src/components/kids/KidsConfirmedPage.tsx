import { Check } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui';
import { kidsMessages } from '@/lib/kids/messages';
import { kidsCoursesHref } from '@/lib/kids/routing';

export function KidsConfirmedPage() {
  const m = kidsMessages;
  return (
    <div className="flex flex-1 flex-col bg-surface">
      <div className="mx-auto flex w-full max-w-[1264px] flex-col px-4 py-8 md:px-6 md:py-12 lg:px-8">
        <div className="flex flex-col items-start justify-center gap-6 rounded-[var(--radius-3xl)] bg-[var(--mint-50)] p-6 md:min-h-[456px] md:p-12">
          <p className="flex items-center gap-2 text-sm font-bold text-[var(--text-success)]">
            <Check className="size-4" aria-hidden />
            معاينة الطلب
          </p>
          <h1 className="max-w-[18ch] text-[length:var(--font-size-display-lg)] leading-tight font-extrabold text-foreground">
            {m.confirmed.title}
          </h1>
          <p className="text-lg text-muted-foreground">هذه معاينة لصفحة التأكيد. لم يُرسل طلب تسجيل ولم يُحجز مكان.</p>
          <Button
            asChild
            size="lg"
            className="min-w-56 rounded-[var(--radius-lg)] bg-accent font-bold text-accent-foreground shadow-none hover:bg-accent-hover active:bg-[var(--accent-700)]"
          >
            <Link href={kidsCoursesHref()}>{m.confirmed.backToCourses}</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
