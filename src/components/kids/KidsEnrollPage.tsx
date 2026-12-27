import Link from 'next/link';
import { EnrollCard } from '@/components/course/detail/EnrollCard';
import type { Course } from '@/lib/api';
import { kidsCourseDetailLabels } from '@/lib/kids/labels/course-detail';
import { kidsMessages } from '@/lib/kids/messages';
import { kidsCourseHref, kidsPath } from '@/lib/kids/routing';

export function KidsEnrollPage({ course }: { course: Course }) {
  const m = kidsMessages;
  return (
    <div className="flex flex-1 flex-col bg-surface">
      <div className="mx-auto flex w-full max-w-[1264px] flex-col items-start gap-6 px-4 py-8 md:px-6 md:py-12 lg:px-8">
        <Link href={kidsCourseHref(course.slug)} className="text-sm font-bold text-primary hover:underline">
          {m.enroll.backToCourse}
        </Link>
        <h1 className="text-[length:var(--font-size-h1)] leading-tight font-extrabold text-foreground">
          {m.enroll.title}
        </h1>
        <p className="text-lg text-muted-foreground">راجعوا تفاصيل الدورة وخيارات التسجيل.</p>
        <EnrollCard
          course={course}
          learnBasePath={kidsPath('/learn')}
          labels={kidsCourseDetailLabels}
          className="w-full max-w-[640px] rounded-3xl border-transparent bg-background shadow-none
            [&_.bg-primary]:bg-accent [&_.bg-primary]:font-bold [&_.bg-primary]:text-accent-foreground
            [&_.bg-primary:hover]:bg-accent-hover [&_.bg-primary:active]:bg-[var(--accent-700)]"
        />
      </div>
    </div>
  );
}
