'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, Circle, Download, FileText } from 'lucide-react';
import { Alert, Badge, Button, Spinner } from '@/components/ui';
import { RichHtml } from '@/components/common/rich-html';
import { completeItem, isApiError, reportProgress, type Lesson } from '@/lib/api';
import { sessionHttp } from '@/lib/session/sessionHttp';
import { usePlayerContext } from './context';
import { CourseFinished } from './course-finished';
import type { LearnLabels } from './labels';
import { ProgressQueue } from './progress-queue';
import { HostedVideo } from './hosted-video';
import { LessonNav } from './lesson-nav';
import type { PlayableLesson } from './types';
import { contentTypeLabel, formatDuration, isInteractiveLab, resolveLessonMedia, type LessonMedia } from './utils';
import { LabFrame } from './lab-frame';

const PROGRESS_REPORT_MS = 20_000;

export interface LessonPlayerProps {
  item: PlayableLesson;
  isPreview?: boolean;
  startAt?: number;
}

export function LessonPlayer({ item, isPreview, startAt = 0 }: LessonPlayerProps) {
  const { isComplete, markCompletedLocal, refresh, setCertificateOpen, labels } = usePlayerContext();
  const lesson = item.lesson;

  const [completed, setCompleted] = useState(lesson.isCompleted);
  const [completing, setCompleting] = useState(false);
  const [completeError, setCompleteError] = useState<string | null>(null);

  const [prevId, setPrevId] = useState(item.id);
  if (prevId !== item.id) {
    setPrevId(item.id);
    setCompleted(lesson.isCompleted);
    setCompleteError(null);
  }

  // Reports are throttled, so one can be waiting when the student opens the next lesson. The queue
  // sends a waiting report against the lesson it was made on, never against the one on screen.
  const queue = useRef<ProgressQueue | null>(null);
  if (queue.current == null) {
    queue.current = new ProgressQueue((report) => {
      void reportProgress(sessionHttp, report.lessonId, report.positionSec).catch(() => undefined);
    }, PROGRESS_REPORT_MS);
  }

  const handleProgress = useCallback(
    (positionSec: number) => {
      queue.current?.report(item.id, positionSec);
    },
    [item.id],
  );

  useEffect(() => {
    const flush = () => queue.current?.flush();
    window.addEventListener('pagehide', flush);
    return () => {
      window.removeEventListener('pagehide', flush);
      flush();
    };
  }, []);

  const markComplete = useCallback(() => {
    if (completing || completed) return;
    setCompleting(true);
    setCompleteError(null);
    void completeItem(sessionHttp, item.id, true)
      .then((result) => {
        setCompleted(result.completed);
        if (result.completed) markCompletedLocal(item.id);
        void refresh();
      })
      .catch((e) => {
        setCompleteError(
          isApiError(e) ? e.userMessage : labels.lesson.saveError,
        );
      })
      .finally(() => setCompleting(false));
  }, [completed, completing, item.id, markCompletedLocal, refresh, labels]);

  const handleEnded = useCallback(() => {
    queue.current?.flush();
    if (!completed && !completing) markComplete();
    else void refresh();
  }, [completed, completing, refresh, markComplete]);

  const duration = formatDuration(lesson.durationMinutes, labels.units);
  const media = resolveLessonMedia(lesson);

  const lab = isInteractiveLab(media);

  const header = (
    <header className="flex shrink-0 flex-wrap items-start justify-between gap-3">
      <div className="flex min-w-0 flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="neutral">{contentTypeLabel(lesson.contentType, labels.contentTypes)}</Badge>
          {duration && <span className="text-sm text-muted-foreground">{duration}</span>}
          {isPreview && <Badge variant="primary">{labels.lesson.previewBadge}</Badge>}
          {completed && <Badge variant="success">{labels.lesson.completedBadge}</Badge>}
        </div>
        <h1 className="text-xl font-bold tracking-tight text-brand-700 sm:text-2xl">
          {lesson.title}
        </h1>
      </div>
    </header>
  );

  return (
    <div className="flex flex-col gap-6">
      {isComplete && <CourseFinished onViewCertificate={() => setCertificateOpen(true)} />}

      {lab ? (
        <div className="flex h-[calc(100svh-6rem)] min-h-[34rem] flex-col gap-3">
          {header}
          <LabFrame src={media.url ?? ''} title={lesson.title} labels={labels.lesson} />
          <LessonNav itemId={item.id} />
        </div>
      ) : (
        <>
          {header}
          <div className="overflow-hidden rounded-2xl border border-border bg-card p-3 shadow-sm sm:p-4">
            {/* Keyed by lesson: a media event queued just before a switch must not land on the
                lesson that replaced it, which would mark the wrong lesson complete. */}
            <LessonBody
              key={item.id}
              lesson={lesson}
              media={media}
              startAt={startAt}
              onProgress={handleProgress}
              onEnded={handleEnded}
              labels={labels}
            />
          </div>
        </>
      )}

      {media.notesHtml && (
        <div className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-6">
          <RichHtml html={media.notesHtml} />
        </div>
      )}

      {lesson.resources.length > 0 && <LessonResources lesson={lesson} labels={labels} />}

      <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant={completed ? 'outline' : 'primary'}
            size="sm"
            onClick={markComplete}
            disabled={completing || completed}
            aria-busy={completing}
          >
            {completing ? (
              <Spinner size="sm" />
            ) : completed ? (
              <CheckCircle2 className="size-4" aria-hidden />
            ) : (
              <Circle className="size-4" aria-hidden />
            )}
            {completed ? labels.lesson.completed : labels.lesson.markComplete}
          </Button>
        </div>

        {completeError && (
          <Alert variant="danger" title={labels.lesson.updateError}>
            {completeError}
          </Alert>
        )}

        {!lab && <LessonNav itemId={item.id} />}
      </div>
    </div>
  );
}

function LessonBody({
  lesson,
  media,
  startAt,
  onProgress,
  onEnded,
  labels,
}: {
  lesson: Lesson;
  media: LessonMedia;
  startAt: number;
  onProgress: (positionSec: number) => void;
  onEnded: () => void;
  labels: LearnLabels;
}) {
  switch (media.kind) {
    case 'video':
      return (
        <HostedVideo
          url={media.url ?? ''}
          startAt={startAt}
          onProgress={onProgress}
          onEnded={onEnded}
          labels={labels.lesson}
        />
      );

    case 'audio':
      return (
        <audio
          controls
          src={media.url ?? undefined}
          className="w-full"
          onTimeUpdate={(e) => onProgress(e.currentTarget.currentTime)}
          onEnded={onEnded}
        />
      );

    case 'image':
      return (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={media.url ?? ''}
          alt={lesson.title}
          className="mx-auto max-h-[70vh] rounded-lg"
        />
      );

    case 'document':
      return (
        <object
          data={media.url ?? ''}
          type="application/pdf"
          className="h-[70vh] w-full rounded-lg border border-border"
        >
          <p className="p-4 text-sm text-muted-foreground">
            {labels.lesson.unsupportedBrowser}{' '}
            <a href={media.url ?? ''} className="text-primary underline" download>
              {labels.lesson.downloadFile}
            </a>
          </p>
        </object>
      );

    case 'iframe':
      return (
        <iframe
          src={media.url ?? ''}
          title={lesson.title}
          loading="lazy"
          allowFullScreen
          className="aspect-video w-full rounded-lg border border-border"
        />
      );

    case 'body':
      return <RichHtml html={lesson.body ?? ''} as="article" className="p-2 sm:p-3" />;

    case 'none':
      return (
        <Alert variant="warning" title={labels.lesson.contentUnavailableTitle}>
          {labels.lesson.contentUnavailableBody}
        </Alert>
      );
  }
}

function LessonResources({ lesson, labels }: { lesson: Lesson; labels: LearnLabels }) {
  return (
    <section className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-6">
      <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-foreground">
        <FileText className="size-4" aria-hidden />
        {labels.lesson.files}
      </h2>
      <ul className="flex flex-col gap-2">
        {lesson.resources.map((resource) => (
          <li key={resource.id}>
            {resource.url ? (
              <a
                href={resource.url}
                download
                className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm text-foreground transition-colors hover:bg-surface-2"
              >
                <Download className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                <span className="truncate">{resource.title || resource.fileName}</span>
              </a>
            ) : (
              <span className="flex items-center gap-2 rounded-lg border border-dashed border-border px-3 py-2 text-sm text-muted-foreground">
                <FileText className="size-4 shrink-0" aria-hidden />
                <span className="truncate">{resource.title || resource.fileName}</span>
                <span className="ms-auto text-xs">{labels.lesson.unavailableDownload}</span>
              </span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
