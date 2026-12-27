import { GraduationCap } from 'lucide-react';
import Link from 'next/link';
import { Button, EmptyState } from '@/components/ui';
import { ACADEMY_LEARN_LABELS, type LearnLabels } from './labels';

export function EnrollmentRequired({
  courseSlug,
  courseTitle,
  courseHref,
  labels = ACADEMY_LEARN_LABELS.enrollment,
}: {
  courseSlug: string;
  courseTitle?: string;
  courseHref?: string;
  labels?: LearnLabels['enrollment'];
}) {
  return (
    <EmptyState
      icon={<GraduationCap />}
      title={labels.title}
      description={
        courseTitle
          ? labels.withCourse.replace('{title}', courseTitle)
          : labels.withoutCourse
      }
      action={
        <div className="flex flex-wrap justify-center gap-2">
          <Button asChild>
            <Link href={courseHref ?? `/courses/${encodeURIComponent(courseSlug)}`}>{labels.viewCourse}</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/profile/courses">{labels.myCourses}</Link>
          </Button>
        </div>
      }
    />
  );
}
