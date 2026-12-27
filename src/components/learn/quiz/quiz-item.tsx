import { LessonNav } from '@/components/learn/player';
import { ACADEMY_QUIZ_LABELS, type QuizLabels } from './labels';
import { QuizRunner } from './quiz-runner';

export interface QuizItemProps {
  lessonId: string;
  courseRef: string;
  title?: string | null;
  labels?: QuizLabels;
}

export function QuizItem({ lessonId, courseRef, title, labels = ACADEMY_QUIZ_LABELS }: QuizItemProps) {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-xl font-bold tracking-tight text-brand-700 sm:text-2xl">
        {title || labels.defaultTitle}
      </h1>
      <QuizRunner lessonId={lessonId} courseRef={courseRef} labels={labels} />
      <LessonNav itemId={lessonId} />
    </div>
  );
}
