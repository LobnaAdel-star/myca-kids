'use client';

import { GraduationCap, LogIn, PlayCircle } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AcceptedPayments } from '@/components/checkout/AcceptedPayments';
import { AddToCartButton } from '@/components/checkout/AddToCartButton';
import { TabbyPricePromo } from '@/components/checkout/TabbySnippet';
import { BundleCrossSells } from '@/components/bundles/BundleCrossSells';
import { Alert, Badge, Button, Progress, Spinner } from '@/components/ui';
import { cn } from '@/lib/utils/cn';
import { isFree, type Course } from '@/lib/api';
import { ApproximatePriceNote, Price } from '@/lib/currency';
import { enrollControl, useViewer } from '@/lib/session';
import { CourseFeatures } from './CourseFeatures';
import { ACADEMY_COURSE_DETAIL_LABELS, type CourseDetailLabels } from './labels';
import { useCourseOverlay } from './use-course-overlay';

export interface EnrollCardProps {
  course: Course;
  className?: string;
  learnBasePath?: string;
  labels?: CourseDetailLabels;
}

export function EnrollCard({
  course,
  className,
  learnBasePath = '/learn',
  labels = ACADEMY_COURSE_DETAIL_LABELS,
}: EnrollCardProps) {
  const viewer = useViewer();
  const pathname = usePathname();
  const overlay = useCourseOverlay(course, labels);
  const copy = labels.enroll;

  const learnHref = `${learnBasePath}/${encodeURIComponent(course.slug || String(course.id))}`;
  const continueHref = overlay.continueItemId
    ? `${learnHref}/${encodeURIComponent(overlay.continueItemId)}`
    : learnHref;

  const free = isFree(course.price) || course.isFree;
  const control = enrollControl(viewer, free);

  return (
    <div
      className={cn(
        'flex min-w-0 flex-col gap-8 rounded-2xl border border-border bg-card p-4 shadow-md sm:p-6',
        className,
      )}
    >
      <div className="flex flex-col gap-3">
        {course.thumbnailUrl ? (
          <div className="relative aspect-video w-full overflow-hidden rounded-2xl">
            <Image
              src={course.thumbnailUrl}
              alt=""
              fill
              sizes="(min-width: 1024px) 340px, 100vw"
              className="object-cover"
              priority
            />
            {course.category && (
              <Badge
                variant="neutral"
                className="absolute start-3 top-3 bg-background/85 backdrop-blur"
              >
                {course.category.name}
              </Badge>
            )}
          </div>
        ) : (
          <div className="relative flex aspect-video w-full items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-brand-100 to-brand-300">
            <GraduationCap className="size-12 text-brand-700/70" aria-hidden />
            {course.category && (
              <Badge
                variant="neutral"
                className="absolute start-3 top-3 bg-background/85 backdrop-blur"
              >
                {course.category.name}
              </Badge>
            )}
          </div>
        )}

        <h2
          title={course.title}
          className="min-w-0 max-w-full line-clamp-2 break-words text-xl font-bold leading-snug text-section-title"
        >
          {course.title}
        </h2>

        <CourseFeatures course={course} labels={labels} />

        {course.isEnrollmentOpen && (
          // The WhatsApp float sits in the corner this line lands in on a phone, so it steps
          // aside while the price is on screen instead of covering it.
          <div data-float-yield>
            <Price money={course.price} lang={labels.locale} locale={labels.numberLocale} className="text-xl font-bold text-primary" />
          </div>
        )}

        {course.isEnrollmentOpen && !free && <ApproximatePriceNote lang={labels.locale} />}

        {course.isEnrollmentOpen && !free && !overlay.isEnrolled && <TabbyPricePromo price={course.price} />}
      </div>

      {overlay.isLoading ? (
        <Button block size="lg" disabled aria-busy>
          {copy.checking}
        </Button>
      ) : overlay.isEnrolled ? (
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">{copy.progressLabel}</span>
              <span className="font-bold text-brand-600">
                {Math.round(overlay.progressPercent)}%
              </span>
            </div>
            <Progress
              value={overlay.progressPercent}
              aria-label={copy.progressAria}
            />
          </div>
          <Button asChild block size="lg">
            <Link href={continueHref}>
              <PlayCircle className="size-4" aria-hidden />
              {overlay.progressPercent > 0 ? copy.continueLearning : copy.startLearning}
            </Link>
          </Button>
          <Button asChild variant="outline" block>
            <Link href="/profile/courses">{copy.myCourses}</Link>
          </Button>
        </div>
      ) : !course.isEnrollmentOpen ? <p className="rounded-xl bg-muted px-4 py-3 text-center text-sm font-medium text-muted-foreground">التسجيل مغلق حالياً</p> : control === 'sign_in' ? (
        <SignInFirst pathname={pathname} labels={labels} />
      ) : control === 'checking' ? (
        <Button block size="lg" disabled aria-busy>
          {copy.checking}
        </Button>
      ) : control === 'enroll_free' ? (
        <div className="flex flex-col gap-3">
          <Button
            block
            size="lg"
            onClick={overlay.enroll}
            disabled={overlay.isLoading}
            aria-busy={overlay.isLoading}
          >
            {overlay.isLoading ? (
              <Spinner size="sm" />
            ) : (
              <PlayCircle className="size-4" aria-hidden />
            )}
            {overlay.isLoading ? copy.enrolling : copy.enrollFree}
          </Button>
          {overlay.enrollError && (
            <Alert variant="danger" title={copy.enrollFailedTitle}>
              {overlay.enrollError}
            </Alert>
          )}
        </div>
      ) : (
        <AddToCartButton course={course} variant="full" labels={labels} />
      )}

      {course.isEnrollmentOpen && !free && !overlay.isEnrolled && <AcceptedPayments className="justify-center" />}

      {course.isEnrollmentOpen && !overlay.isEnrolled && <BundleCrossSells bundles={course.bundles} />}
    </div>
  );
}

function SignInFirst({ pathname, labels }: { pathname: string; labels: CourseDetailLabels }) {
  const copy = labels.enroll;
  return (
    <div className="flex flex-col gap-3">
      <Button asChild block size="lg">
        <Link href={`/login?returnUrl=${encodeURIComponent(pathname)}`}>
          <LogIn className="size-4" aria-hidden />
          {copy.signInContinue}
        </Link>
      </Button>
      <Button asChild variant="outline" block>
        <Link href="/register">{copy.createAccount}</Link>
      </Button>
    </div>
  );
}
