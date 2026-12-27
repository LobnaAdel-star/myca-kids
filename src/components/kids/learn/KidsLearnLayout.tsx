import type { ReactNode } from 'react';
import { EnrollmentRequired, LearnShell } from '@/components/learn/player';
import { KidsSignInRequired } from '@/components/kids/learn/KidsSignInRequired';
import { loadKidsCourse } from '@/components/kids/KidsCourseRoute';
import { kidsLearnLabels, kidsLearnPaths } from '@/components/kids/learn/paths';
import { authToken, serverHttp } from '@/lib/api/http.server';
import { getCoursePlayer, isApiError, type CoursePlayer } from '@/lib/api';
import { kidsCourseHref } from '@/lib/kids/routing';
import styles from './KidsLearning.module.css';

export async function KidsLearnLayout({
  courseSlug,
  children,
}: {
  courseSlug: string;
  children: ReactNode;
}) {
  const course = await loadKidsCourse(courseSlug);

  if (!(await authToken())) return <KidsSignInRequired />;

  let player: CoursePlayer | null = null;
  try {
    player = await getCoursePlayer(serverHttp, courseSlug);
  } catch (err) {
    if (isApiError(err) && err.status === 401) return <KidsSignInRequired />;
    if (isApiError(err) && (err.status === 403 || err.status === 404)) player = null;
    else throw err;
  }

  const labels = kidsLearnLabels;

  if (!player) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-16">
        <EnrollmentRequired
          courseSlug={courseSlug}
          courseTitle={course.title}
          courseHref={kidsCourseHref(course.slug)}
          labels={labels.enrollment}
        />
      </div>
    );
  }

  return (
    <div className={styles.shell}>
      <LearnShell courseSlug={courseSlug} initialPlayer={player} paths={kidsLearnPaths()} labels={labels}>
        {children}
      </LearnShell>
    </div>
  );
}
