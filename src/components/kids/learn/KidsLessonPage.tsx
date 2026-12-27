import { notFound } from 'next/navigation';
import { Alert } from '@/components/ui';
import { AssignmentItem, describeLock, findItem, LessonPlayer, LockedLesson } from '@/components/learn/player';
import { QuizItem } from '@/components/learn/quiz';
import { loadKidsCourse } from '@/components/kids/KidsCourseRoute';
import { kidsLearnLabels } from '@/components/kids/learn/paths';
import { serverHttp } from '@/lib/api/http.server';
import { getCoursePlayer, getPlayableItem, isApiError, type PlayableItem } from '@/lib/api';
import { resumeStartAtFor } from '@/lib/api/lesson-progress';
import { kidsAssignmentLabels } from '@/lib/kids/labels/assignment';
import { kidsQuizLabels } from '@/lib/kids/labels/quiz';
import styles from './KidsLearning.module.css';

export async function KidsLessonPage({
  courseSlug,
  lessonId,
}: {
  courseSlug: string;
  lessonId: string;
}) {
  await loadKidsCourse(courseSlug);
  const labels = kidsLearnLabels;

  const player = await getCoursePlayer(serverHttp, courseSlug).catch((err: unknown) => {
    if (isApiError(err) && (err.status === 403 || err.status === 404)) return null;
    throw err;
  });
  const outlineItem = player ? findItem(player.sections, lessonId) : undefined;

  let item: PlayableItem;
  try {
    item = await getPlayableItem(serverHttp, courseSlug, lessonId);
  } catch (err) {
    if (isApiError(err)) {
      if (err.status === 404) notFound();
      if (err.status === 401 || err.status === 403) {
        const message = describeLock(
          outlineItem,
          player?.sections ?? [],
          player?.enrollment.enrolledAt,
          err.userMessage,
          labels.previewOnly,
        );
        return <LockedLesson message={message} labels={labels.locked} />;
      }
    }
    throw err;
  }

  if (item.type === 'quiz') {
    return (
      <QuizItem
        lessonId={lessonId}
        courseRef={courseSlug}
        title={item.title}
        labels={kidsQuizLabels}
      />
    );
  }

  if (item.type === 'assignment') {
    return <AssignmentItem title={item.title} labels={kidsAssignmentLabels} />;
  }

  if (!item.lesson) {
    return (
      <Alert variant="warning" title={labels.lesson.contentUnavailableTitle}>
        {labels.lesson.loadFailedBody}
      </Alert>
    );
  }

  if (item.lesson.isLocked) {
    return (
      <LockedLesson
        message={describeLock(
          outlineItem,
          player?.sections ?? [],
          player?.enrollment.enrolledAt,
          labels.lesson.lockedFallback,
          labels.previewOnly,
        )}
        labels={labels.locked}
      />
    );
  }

  return (
    <div className={styles.lesson}>
      <LessonPlayer
        item={{ ...item, type: 'lesson' as const, lesson: item.lesson }}
        isPreview={outlineItem?.isPreview}
        startAt={await resumeStartAtFor(serverHttp, lessonId)}
      />
    </div>
  );
}
