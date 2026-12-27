'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useCallback, useMemo, useState } from 'react';
import { enrollFree, isApiError, type Course, type ID } from '@/lib/api';
import { qk } from '@/lib/api/queries';
import { sessionHttp } from '@/lib/session/sessionHttp';
import { courseEnrollBusy, ENROL_WAIT_MS } from './enrollState';
import { ACADEMY_COURSE_DETAIL_LABELS, type CourseDetailLabels } from './labels';

export interface CourseOverlay {
  isLoading: boolean;
  isEnrolled: boolean;
  progressPercent: number;
  unlocked: ReadonlyMap<ID, boolean>;
  completed: ReadonlySet<ID>;
  continueItemId: ID | null;
  enroll: () => void;
  enrollError: string | null;
}

export function useCourseOverlay(
  course: Course,
  labels: CourseDetailLabels = ACADEMY_COURSE_DETAIL_LABELS,
): CourseOverlay {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [enrolling, setEnrolling] = useState(false);
  const [requested, setRequested] = useState(false);
  const [enrollError, setEnrollError] = useState<string | null>(null);

  // The rule lives in enrollState.ts so it can be tested on its own: the POST resolving is not
  // the same as being enrolled, and the button has to stay busy across that gap.
  const busy = courseEnrollBusy({ enrolling, requested, isEnrolled: course.isEnrolled });

  const derived = useMemo(() => {
    const unlocked = new Map<ID, boolean>();
    const completed = new Set<ID>();
    let continueItemId: ID | null = null;

    for (const section of course.curriculum) {
      for (const item of section.items) {
        unlocked.set(item.id, !item.isLocked);
        if (item.isCompleted) completed.add(item.id);
        if (!continueItemId && !item.isCompleted && !item.isLocked) continueItemId = item.id;
      }
    }

    return { unlocked, completed, continueItemId };
  }, [course.curriculum]);

  const enroll = useCallback(() => {
    if (busy) return;
    setEnrolling(true);
    setEnrollError(null);
    void enrollFree(sessionHttp, course.id)
      .then(() => {
        setEnrolling(false);
        setRequested(true);
        window.setTimeout(() => setRequested(false), ENROL_WAIT_MS);
        const ref = course.slug || String(course.id);
        void queryClient.invalidateQueries({ queryKey: qk.courses.detail(ref) });
        void queryClient.invalidateQueries({ queryKey: qk.courses.all });
        void queryClient.invalidateQueries({ queryKey: qk.myCourses.all });
        router.refresh();
      })
      .catch((e) => {
        setEnrollError(isApiError(e) ? e.userMessage : labels.enroll.enrollFailed);
        setEnrolling(false);
      });
  }, [busy, course.id, course.slug, labels, queryClient, router]);

  return {
    isLoading: busy,
    isEnrolled: course.isEnrolled,
    progressPercent: course.progress?.percent ?? 0,
    unlocked: derived.unlocked,
    completed: derived.completed,
    continueItemId: derived.continueItemId,
    enroll,
    enrollError,
  };
}
