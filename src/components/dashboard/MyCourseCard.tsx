import { ArrowLeft, CheckCircle2, GraduationCap } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { Badge, Button } from '@/components/ui';
import { cn } from '@/lib/utils/cn';
import type { Enrollment } from '@/lib/api';
import { accessEnded } from '@/lib/api/enrolment-status';
import {
  CTA_LABEL,
  learningHref,
  ENROLLMENT_STATUS_META,
  isCompleted,
  learningCta,
  progressPercent,
} from './utils';

export interface MyCourseCardProps {
  item: Enrollment;
  className?: string;
}

export function MyCourseCard({ item, className }: MyCourseCardProps) {
  const { course } = item;

  if (!course.id || !course.slug) {
    return (
      <article
        className={cn(
          'flex flex-col justify-center gap-1 rounded-2xl border border-dashed border-border bg-surface p-5 text-start text-sm',
          className,
        )}
      >
        <p className="font-semibold text-foreground">الدورة غير متاحة</p>
        <p className="text-muted-foreground">
          لم يعد هذا التسجيل متاحًا. تواصل مع الدعم إذا كنت تعتقد أن هذا خطأ.
        </p>
      </article>
    );
  }

  const pct = progressPercent(item);
  const completed = isCompleted(item);
  const ended = accessEnded(item.status);
  const cta = learningCta(item);
  const status = ENROLLMENT_STATUS_META[item.status];
  const href = learningHref(item);
  const progressLabelId = `progress-${item.id}`;

  return (
    <article
      className={cn(
        'group flex flex-col overflow-hidden rounded-2xl border border-border bg-card text-start text-card-foreground shadow-sm transition-shadow hover:shadow-md',
        className,
      )}
    >
      <div className="relative flex aspect-video items-center justify-center overflow-hidden bg-gradient-to-br from-brand-500 via-brand-600 to-brand-700">
        {course.thumbnailUrl ? (
          <Image
            src={course.thumbnailUrl}
            alt=""
            fill
            sizes="(min-width: 1024px) 320px, (min-width: 640px) 45vw, 90vw"
            className="object-cover transition-transform duration-200 group-hover:scale-105"
          />
        ) : (
          <GraduationCap
            className="size-10 text-brand-100/70 transition-transform duration-200 group-hover:scale-110"
            aria-hidden
          />
        )}
        {completed && (
          <Badge
            variant="success"
            className="absolute end-3 top-3 bg-background/85 backdrop-blur"
          >
            <CheckCircle2 className="size-3" aria-hidden />
            مكتملة
          </Badge>
        )}
        {!completed && !ended && (
          <Badge
            variant="secondary"
            className="absolute end-3 top-3 border-transparent bg-secondary px-3 text-secondary-foreground"
          >
            جديد
          </Badge>
        )}
        {ended && (
          <Badge
            variant={status.variant}
            className="absolute start-3 top-3 bg-background/85 backdrop-blur"
          >
            {status.label}
          </Badge>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        <h3 className="text-base font-bold leading-snug tracking-tight text-primary">
          <Link
            href={`/courses/${course.slug}`}
            className="line-clamp-2 rounded-sm outline-none focus-visible:underline"
          >
            {course.title}
          </Link>
        </h3>

        <div className="flex flex-col gap-1.5">
          <div className="h-1.5 w-full rounded-full bg-neutral-300">
            <div
              className="h-full rounded-e-full bg-primary transition-[width] duration-300"
              style={{ width: `${pct}%` }}
              role="progressbar"
              aria-labelledby={progressLabelId}
              aria-valuenow={pct}
              aria-valuemin={0}
              aria-valuemax={100}
            />
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold tabular-nums text-primary">{pct}%</span>
            <span id={progressLabelId} className="font-medium text-primary">
              إجمالي مستوى التقدم
            </span>
          </div>
        </div>

        <div className="mt-auto pt-1">
          <Button asChild block variant={completed ? 'outline' : 'primary'} size="sm">
            <Link href={href}>
              {CTA_LABEL[cta]}
              <ArrowLeft className="size-4" aria-hidden />
            </Link>
          </Button>
        </div>
      </div>
    </article>
  );
}
