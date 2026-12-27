'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarClock, CheckCircle2, Circle, CircleDot, ClipboardList, RotateCw } from 'lucide-react';
import { RichHtml } from '@/components/common/rich-html';
import { Alert, Badge, Button, Skeleton } from '@/components/ui';
import {
  getAssignmentSubmissions,
  getLessonAssignment,
  isApiError,
  type AssignmentSubmission,
  type AssignmentView,
} from '@/lib/api';
import { assignmentPhase, formatAssignmentDate } from '@/lib/api/assignments';
import { sessionHttp, useMe } from '@/lib/session';
import { cn } from '@/lib/utils/cn';
import { AssignmentHistory, Feedback } from './assignment-history';
import { ACADEMY_ASSIGNMENT_LABELS, type AssignmentLabels, fillLabel } from './assignment-labels';
import { phaseMeta } from './assignment-phase';
import { AssignmentSubmitForm } from './assignment-submit-form';
import { usePlayerContext } from './context';
import { learnKeys } from './hooks';
import { LessonNav } from './lesson-nav';
import { LockedLesson } from './locked-lesson';
import { describeLock, findItem } from './utils';

const DIGITS = 'ar-EG-u-nu-latn';

function retryTransient(failureCount: number, error: unknown): boolean {
  return failureCount < 1 && !(isApiError(error) && error.status < 500);
}

export function AssignmentItem({
  title,
  labels = ACADEMY_ASSIGNMENT_LABELS,
}: {
  title: string;
  labels?: AssignmentLabels;
}) {
  const { currentItemId, sections, refresh, labels: playerLabels } = usePlayerContext();
  const lessonId = currentItemId ?? '';
  const queryClient = useQueryClient();
  const timeZone = useMe().data?.timezone ?? null;

  const viewQuery = useQuery({
    queryKey: learnKeys.assignment(lessonId),
    queryFn: () => getLessonAssignment(sessionHttp, lessonId),
    enabled: lessonId !== '',
    retry: retryTransient,
  });

  const historyQuery = useQuery({
    queryKey: learnKeys.assignmentSubmissions(lessonId),
    queryFn: () => getAssignmentSubmissions(sessionHttp, lessonId),
    enabled: viewQuery.isSuccess,
    retry: retryTransient,
  });

  const reload = () => {
    void queryClient.invalidateQueries({ queryKey: learnKeys.assignment(lessonId) });
  };

  const handleSubmitted = () => {
    reload();
    void refresh();
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
          <ClipboardList className="size-5" aria-hidden />
        </span>
        <h1 className="text-xl font-bold tracking-tight text-brand-700 sm:text-2xl">{title}</h1>
      </div>

      {viewQuery.isPending ? (
        <AssignmentSkeleton />
      ) : viewQuery.isError ? (
        <AssignmentError
          error={viewQuery.error}
          lockedMessage={describeLock(
            findItem(sections, lessonId),
            sections,
            undefined,
            labels.load.lockedFallback,
            playerLabels.previewOnly,
          )}
          onRetry={() => void viewQuery.refetch()}
          retrying={viewQuery.isFetching}
          labels={labels}
        />
      ) : (
        <>
          <AssignmentOverview view={viewQuery.data} timeZone={timeZone} labels={labels} />
          {viewQuery.data.latest && (
            <LatestAttempt
              view={viewQuery.data}
              latest={viewQuery.data.latest}
              timeZone={timeZone}
              labels={labels}
            />
          )}
          <BlockedNotice view={viewQuery.data} labels={labels} />
          {viewQuery.data.canSubmit && (
            <AssignmentSubmitForm
              key={viewQuery.data.attemptsUsed}
              lessonId={lessonId}
              view={viewQuery.data}
              onSubmitted={handleSubmitted}
              onStale={reload}
              labels={labels}
            />
          )}
          <AssignmentHistory
            submissions={historyQuery.data}
            isPending={historyQuery.isPending}
            isError={historyQuery.isError}
            onRetry={() => void historyQuery.refetch()}
            maxPoints={viewQuery.data.assignment.maxPoints}
            timeZone={timeZone}
            labels={labels}
          />
        </>
      )}

      {lessonId && <LessonNav itemId={lessonId} />}
    </div>
  );
}

function AssignmentSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-busy>
      <Skeleton className="h-40 w-full rounded-2xl" />
      <Skeleton className="h-56 w-full rounded-2xl" />
    </div>
  );
}

function AssignmentError({
  error,
  lockedMessage,
  onRetry,
  retrying,
  labels,
}: {
  error: unknown;
  lockedMessage: string;
  onRetry: () => void;
  retrying: boolean;
  labels: AssignmentLabels;
}) {
  if (isApiError(error) && (error.status === 401 || error.status === 403)) {
    return <LockedLesson message={lockedMessage} />;
  }
  if (isApiError(error) && error.status === 404) {
    return (
      <Alert variant="warning" title={labels.load.notFoundTitle}>
        {labels.load.notFoundBody}
      </Alert>
    );
  }
  return (
    <Alert variant="danger" title={labels.load.errorTitle}>
      <div className="flex flex-col items-start gap-2">
        <span>{isApiError(error) ? error.userMessage : labels.load.checkConnection}</span>
        <Button variant="outline" size="sm" onClick={onRetry} disabled={retrying}>
          <RotateCw aria-hidden />
          {labels.load.retry}
        </Button>
      </div>
    </Alert>
  );
}

function DeadlineBadge({
  view,
  timeZone,
  labels,
}: {
  view: AssignmentView;
  timeZone: string | null;
  labels: AssignmentLabels;
}) {
  const { assignment } = view;
  if (!view.isLateNow) return null;
  if (assignment.latePolicy === 'deny') return <Badge variant="danger">{labels.badge.deadlinePassed}</Badge>;
  const lateUntil = formatAssignmentDate(assignment.lateUntil, timeZone);
  return (
    <Badge variant="warning">
      {lateUntil ? fillLabel(labels.badge.lateUntil, { until: lateUntil }) : labels.badge.lateAccepted}
    </Badge>
  );
}

function AssignmentOverview({
  view,
  timeZone,
  labels,
}: {
  view: AssignmentView;
  timeZone: string | null;
  labels: AssignmentLabels;
}) {
  const { assignment } = view;
  const phase = phaseMeta(labels.phase)[assignmentPhase(view.latest)];
  const dueAt = formatAssignmentDate(assignment.dueAt, timeZone);

  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={phase.variant}>{phase.label}</Badge>
        <DeadlineBadge view={view} timeZone={timeZone} labels={labels} />
      </div>

      <dl className="grid gap-3 text-sm sm:grid-cols-3">
        <div className="flex flex-col gap-0.5">
          <dt className="text-xs text-muted-foreground">{labels.overview.due}</dt>
          <dd className="flex items-center gap-1.5 font-semibold text-foreground">
            <CalendarClock className="size-4 shrink-0 text-muted-foreground" aria-hidden />
            {dueAt ?? labels.overview.noDeadline}
          </dd>
        </div>
        <div className="flex flex-col gap-0.5">
          <dt className="text-xs text-muted-foreground">{labels.overview.passScore}</dt>
          <dd className="font-semibold text-foreground">
            {fillLabel(labels.overview.passOutOf, {
              pass: assignment.passPoints.toLocaleString(DIGITS),
              max: assignment.maxPoints.toLocaleString(DIGITS),
            })}
          </dd>
        </div>
        <div className="flex flex-col gap-0.5">
          <dt className="text-xs text-muted-foreground">{labels.overview.attempts}</dt>
          <dd className="font-semibold text-foreground">
            {assignment.maxAttempts === 0
              ? fillLabel(labels.overview.attemptsUnlimited, {
                  used: view.attemptsUsed.toLocaleString(DIGITS),
                })
              : fillLabel(labels.overview.attemptsOf, {
                  used: view.attemptsUsed.toLocaleString(DIGITS),
                  max: assignment.maxAttempts.toLocaleString(DIGITS),
                })}
          </dd>
        </div>
      </dl>

      <p className="text-xs text-muted-foreground">
        {assignment.completionRule === 'on_submit'
          ? labels.overview.completionOnSubmit
          : labels.overview.completionOnPass}
      </p>

      {assignment.instructions ? (
        <RichHtml html={assignment.instructions} />
      ) : (
        <p className="text-sm text-muted-foreground">{labels.overview.noInstructions}</p>
      )}
    </section>
  );
}

type StepState = 'done' | 'current' | 'upcoming';

interface TimelineStep {
  label: string;
  state: StepState;
  at: string | null;
}

function timelineSteps(
  latest: AssignmentSubmission,
  timeZone: string | null,
  labels: AssignmentLabels['timeline'],
): TimelineStep[] {
  const decided = latest.status === 'graded' || latest.status === 'returned';
  const inReview = latest.status === 'under_review';
  const outcome =
    latest.status === 'returned' ? labels.returned : latest.status === 'graded' ? labels.graded : labels.grading;

  return [
    { label: labels.submitted, state: 'done', at: formatAssignmentDate(latest.submittedAt, timeZone) },
    { label: labels.underReview, state: decided ? 'done' : inReview ? 'current' : 'upcoming', at: null },
    { label: outcome, state: decided ? 'done' : 'upcoming', at: formatAssignmentDate(latest.gradedAt, timeZone) },
  ];
}

function StepIcon({ state }: { state: StepState }) {
  if (state === 'done') return <CheckCircle2 className="size-5 shrink-0 text-secondary" aria-hidden />;
  if (state === 'current') return <CircleDot className="size-5 shrink-0 text-warning" aria-hidden />;
  return <Circle className="size-5 shrink-0 text-muted-foreground" aria-hidden />;
}

function LatestAttempt({
  view,
  latest,
  timeZone,
  labels,
}: {
  view: AssignmentView;
  latest: AssignmentSubmission;
  timeZone: string | null;
  labels: AssignmentLabels;
}) {
  const phase = assignmentPhase(latest);

  return (
    <section
      aria-labelledby="assignment-latest"
      className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5"
    >
      <div className="flex flex-wrap items-center gap-2">
        <h2 id="assignment-latest" className="text-base font-bold text-brand-700">
          {fillLabel(labels.latest.title, { attempt: latest.attemptNo.toLocaleString(DIGITS) })}
        </h2>
        {latest.isLate && <Badge variant="warning">{labels.badge.late}</Badge>}
      </div>

      <ol className="flex flex-col gap-3 sm:flex-row sm:gap-6">
        {timelineSteps(latest, timeZone, labels.timeline).map((step) => (
          <li
            key={step.label}
            className="flex items-start gap-2"
            aria-current={step.state === 'current' ? 'step' : undefined}
          >
            <StepIcon state={step.state} />
            <div className="flex flex-col">
              <span
                className={cn(
                  'text-sm font-semibold',
                  step.state === 'upcoming' ? 'text-muted-foreground' : 'text-foreground',
                )}
              >
                {step.label}
              </span>
              {step.state === 'done' && step.at && (
                <span className="text-xs text-muted-foreground">{step.at}</span>
              )}
            </div>
          </li>
        ))}
      </ol>

      {latest.grade !== null && (
        <p className="text-sm text-foreground">
          {labels.latest.gradeLabel}{' '}
          <span className="font-bold">
            {latest.grade.toLocaleString(DIGITS)} / {view.assignment.maxPoints.toLocaleString(DIGITS)}
          </span>
        </p>
      )}

      {phase === 'passed' && <Alert variant="success" title={labels.latest.passedTitle} />}
      {phase === 'failed' && (
        <Alert variant="danger" title={labels.latest.failedTitle}>
          {view.canSubmit ? retryHint(view, labels) : null}
        </Alert>
      )}
      {phase === 'returned' && (
        <Alert variant="warning" title={labels.latest.returnedTitle}>
          {view.canSubmit ? labels.latest.returnedHint : null}
        </Alert>
      )}
      {(phase === 'submitted' || phase === 'under_review') && (
        <Alert variant="info" title={labels.latest.receivedTitle}>
          {labels.latest.receivedBody}
        </Alert>
      )}

      {latest.feedback && <Feedback text={latest.feedback} grader={latest.graderName} labels={labels} />}
    </section>
  );
}

function retryHint(view: AssignmentView, labels: AssignmentLabels): string {
  if (view.attemptsLeft === null) return labels.latest.retryHint;
  return fillLabel(labels.latest.retryHintLeft, { left: view.attemptsLeft.toLocaleString(DIGITS) });
}

function BlockedNotice({ view, labels }: { view: AssignmentView; labels: AssignmentLabels }) {
  if (view.blockedReason === 'attempts_exhausted') {
    return (
      <Alert variant="warning" title={labels.blocked.exhaustedTitle}>
        {labels.blocked.exhaustedBody}
      </Alert>
    );
  }
  if (view.blockedReason === 'closed') {
    return (
      <Alert variant="danger" title={labels.blocked.closedTitle}>
        {labels.blocked.closedBody}
      </Alert>
    );
  }
  return null;
}
