import { GraduationCap } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { AddToCartButton } from '@/components/checkout/AddToCartButton';
import { Badge, Button, Rating } from '@/components/ui';
import { cn } from '@/lib/utils/cn';
import { Price } from '@/lib/currency';
import { isFree, type CourseLevel, type CourseSummary } from '@/lib/api';

export interface CourseCardProps {
  course: CourseSummary;
  instructorName?: string;
  className?: string;
  numberLocale?: string;
}

const NEW_WINDOW_MS = 30 * 24 * 60 * 60 * 1000;

const DIFFICULTY_LABELS: Record<CourseLevel, string> = {
  beginner: 'مبتدئ',
  intermediate: 'متوسّط',
  advanced: 'متقدّم',
  all_levels: 'كل المستويات',
};

const AR_NUM = 'ar-EG-u-nu-latn';

function isNewCourse(course: CourseSummary): boolean {
  if (!course.publishedAt) return false;
  const published = new Date(course.publishedAt).getTime();
  return Number.isFinite(published) && Date.now() - published < NEW_WINDOW_MS;
}

function MetaChip({ children }: { children: ReactNode }) {
  return (
    <span className="whitespace-nowrap text-xs font-semibold leading-4 text-neutral-100">
      {children}
    </span>
  );
}

export function CourseCard({ course, instructorName, className, numberLocale = AR_NUM }: CourseCardProps) {
  const showRating = course.rating.count > 0;
  const isNew = isNewCourse(course);
  const displayInstructor = instructorName ?? course.instructor?.name ?? null;
  const free = isFree(course.price) || course.isFree;

  const metaLabels: string[] = [DIFFICULTY_LABELS[course.level]];
  if (course.lessonCount > 0) {
    metaLabels.push(`${course.lessonCount.toLocaleString(numberLocale)} درس`);
  }

  return (
    <article
      className={cn(
        'group flex flex-col overflow-hidden rounded-2xl border border-solid border-border bg-card text-card-foreground shadow-sm transition-colors hover:border-border-hover',
        className,
      )}
    >
      <div className="relative aspect-[276/202] w-full overflow-hidden">
        {course.thumbnailUrl ? (
          <Image
            src={course.thumbnailUrl}
            alt=""
            fill
            sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 327px"
            className="object-cover"
          />
        ) : (
          <div className="flex size-full items-center justify-center bg-gradient-to-br from-brand-500 via-brand-600 to-brand-700">
            <GraduationCap className="size-12 text-brand-100/70" aria-hidden />
          </div>
        )}

        {isNew && (
          <Badge
            variant="danger"
            className="absolute start-4 top-4 border-transparent bg-danger px-4 py-0.5 text-sm font-medium leading-6 text-danger-foreground"
          >
            جديد
          </Badge>
        )}

        <div
          className={cn(
            'absolute inset-x-0 bottom-0 flex items-center justify-center gap-4',
            'bg-brand-950/75 px-4 py-2 backdrop-blur-[5px]',
            'translate-y-full transition-transform duration-200 ease-out',
            'group-hover:translate-y-0 group-focus-within:translate-y-0',
            'motion-reduce:transition-none',
          )}
        >
          {metaLabels.map((label, i) => (
            <span key={label} className="flex items-center gap-4">
              {i > 0 && <span aria-hidden className="h-[13px] w-px bg-neutral-100/50" />}
              <MetaChip>{label}</MetaChip>
            </span>
          ))}
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-6 p-4">
        <div className="flex flex-col gap-2">
          <h2 className="line-clamp-2 text-start text-base font-extrabold leading-6 text-brand-500">
            <Link
              href={`/courses/${course.slug}`}
              className="rounded-sm outline-none transition-colors hover:text-brand-600 focus-visible:underline"
            >
              {course.title}
            </Link>
          </h2>

          {displayInstructor && (
            <p className="flex h-5 items-center text-sm leading-4 text-muted-foreground">
              {displayInstructor}
            </p>
          )}

          {showRating && (
            <div className="flex items-center gap-1.5">
              <span className="text-sm leading-4 text-accent-700">
                {course.rating.average.toFixed(1)}
              </span>
              <Rating value={course.rating.average} size="sm" />
              <span className="text-sm leading-4 text-muted-foreground">
                ({course.rating.count.toLocaleString(numberLocale)})
              </span>
            </div>
          )}

          {course.isEnrollmentOpen !== false && (
            <p className="flex items-center gap-2.5 whitespace-nowrap text-start">
              <Price
                money={course.price}
                locale={numberLocale}
                className="text-base font-bold leading-6 text-brand-500"
              />
              {!free && course.compareAtPrice && (
                <Price
                  money={course.compareAtPrice}
                  locale={numberLocale}
                  freeLabel={null}
                  showApproximate={false}
                  className="text-sm font-normal leading-4 text-muted-foreground line-through"
                />
              )}
            </p>
          )}
          {course.isEnrollmentOpen === false && <Badge variant="warning" className="w-fit">التسجيل مغلق</Badge>}
        </div>

        <div className="mt-auto">
          {course.isEnrolled ? (
            <Button asChild block size="md" className="rounded-full text-base font-semibold">
              <Link href={`/courses/${course.slug}`}>انتقل إلى الدورة</Link>
            </Button>
          ) : course.isEnrollmentOpen !== false && free ? (
            <Button asChild block size="md" className="rounded-full text-base font-semibold">
              <Link href={`/courses/${course.slug}`}>
                سجّل مجاناً
              </Link>
            </Button>
          ) : course.isEnrollmentOpen !== false ? (
            <AddToCartButton
              course={course}
              variant="compact"
              className="rounded-full text-base font-semibold"
            />
          ) : null}
        </div>
      </div>
    </article>
  );
}
