import { Lock } from 'lucide-react';
import { ACADEMY_LEARN_LABELS, type LearnLabels } from './labels';

export interface LockedLessonProps {
  message?: string;
  labels?: LearnLabels['locked'];
}

export function LockedLesson({ message, labels = ACADEMY_LEARN_LABELS.locked }: LockedLessonProps) {
  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-sm">
      <div className="flex aspect-video flex-col items-center justify-center gap-4 bg-gradient-to-br from-surface to-surface-2 px-6 text-center">
        <span className="flex size-16 items-center justify-center rounded-full bg-background/70 text-muted-foreground shadow-sm backdrop-blur">
          <Lock className="size-8" aria-hidden />
        </span>
        <div className="flex flex-col gap-1">
          <h2 className="text-lg font-semibold text-foreground sm:text-xl">{labels.title}</h2>
          <p className="mx-auto max-w-md text-sm text-muted-foreground">
            {message ?? labels.fallback}
          </p>
        </div>
      </div>
    </div>
  );
}
