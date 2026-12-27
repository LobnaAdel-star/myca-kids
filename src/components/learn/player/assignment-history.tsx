'use client';

import { FileDown, History, RotateCw } from 'lucide-react';
import { Alert, Badge, Button, EmptyState, Skeleton } from '@/components/ui';
import { submissionFileHref, type AssignmentSubmission } from '@/lib/api';
import { assignmentPhase, formatAssignmentDate, formatFileSize } from '@/lib/api/assignments';
import { dominantDirection } from '@/lib/utils/rich-html';
import { ACADEMY_ASSIGNMENT_LABELS, type AssignmentLabels, fillLabel } from './assignment-labels';
import { phaseMeta } from './assignment-phase';

export interface AssignmentHistoryProps {
  submissions: AssignmentSubmission[] | undefined;
  isPending: boolean;
  isError: boolean;
  onRetry: () => void;
  maxPoints: number;
  timeZone: string | null;
  labels?: AssignmentLabels;
}

export function AssignmentHistory({
  submissions,
  isPending,
  isError,
  onRetry,
  maxPoints,
  timeZone,
  labels = ACADEMY_ASSIGNMENT_LABELS,
}: AssignmentHistoryProps) {
  return (
    <section aria-labelledby="assignment-history" className="flex flex-col gap-3">
      <h2 id="assignment-history" className="text-base font-bold text-brand-700">
        {labels.history.title}
      </h2>
      {isPending ? (
        <div className="flex flex-col gap-3">
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-24 w-full rounded-xl" />
        </div>
      ) : isError ? (
        <Alert variant="danger" title={labels.history.errorTitle}>
          <div className="flex flex-col items-start gap-2">
            <span>{labels.load.checkConnection}</span>
            <Button variant="outline" size="sm" onClick={onRetry}>
              <RotateCw aria-hidden />
              {labels.load.retry}
            </Button>
          </div>
        </Alert>
      ) : !submissions || submissions.length === 0 ? (
        <EmptyState icon={<History />} title={labels.history.empty} description={labels.history.emptyDescription} />
      ) : (
        <ol className="flex flex-col gap-3">
          {submissions.map((submission) => (
            <AttemptRow
              key={submission.id}
              submission={submission}
              maxPoints={maxPoints}
              timeZone={timeZone}
              labels={labels}
            />
          ))}
        </ol>
      )}
    </section>
  );
}

function AttemptRow({
  submission,
  maxPoints,
  timeZone,
  labels,
}: {
  submission: AssignmentSubmission;
  maxPoints: number;
  timeZone: string | null;
  labels: AssignmentLabels;
}) {
  const phase = phaseMeta(labels.phase)[assignmentPhase(submission)];
  const submittedAt = formatAssignmentDate(submission.submittedAt, timeZone);

  return (
    <li className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-semibold text-foreground">
          {fillLabel(labels.history.attempt, { attempt: submission.attemptNo.toLocaleString('ar-EG-u-nu-latn') })}
        </span>
        <Badge variant={phase.variant}>{phase.label}</Badge>
        {submission.isLate && <Badge variant="warning">{labels.badge.late}</Badge>}
        {submission.grade !== null && (
          <Badge variant="outline">
            {submission.grade.toLocaleString('ar-EG-u-nu-latn')} /{' '}
            {maxPoints.toLocaleString('ar-EG-u-nu-latn')}
          </Badge>
        )}
      </div>
      {submittedAt && (
        <p className="text-xs text-muted-foreground">{fillLabel(labels.history.submittedAt, { at: submittedAt })}</p>
      )}
      {submission.body && (
        <p
          dir={dominantDirection(submission.body)}
          className="whitespace-pre-wrap break-words rounded-lg bg-surface-2 p-3 text-sm text-foreground"
        >
          {submission.body}
        </p>
      )}
      {submission.files.length > 0 && (
        <ul className="flex flex-col gap-1.5">
          {submission.files.map((file) => (
            <li key={file.id}>
              <a
                href={submissionFileHref(submission.id, file.id)}
                download={file.originalName}
                className="inline-flex max-w-full items-center gap-2 text-sm text-primary underline-offset-4 hover:underline"
              >
                <FileDown className="size-4 shrink-0" aria-hidden />
                <span className="truncate" dir={dominantDirection(file.originalName)}>
                  {file.originalName}
                </span>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {formatFileSize(file.size)}
                </span>
              </a>
            </li>
          ))}
        </ul>
      )}
      {submission.feedback && (
        <Feedback text={submission.feedback} grader={submission.graderName} labels={labels} />
      )}
    </li>
  );
}

export function Feedback({
  text,
  grader,
  labels = ACADEMY_ASSIGNMENT_LABELS,
}: {
  text: string;
  grader: string | null;
  labels?: AssignmentLabels;
}) {
  return (
    <div className="flex flex-col gap-1 border-s-2 border-secondary ps-3">
      <span className="text-xs font-semibold text-muted-foreground">
        {grader ? fillLabel(labels.feedback.from, { grader }) : labels.feedback.title}
      </span>
      <p dir={dominantDirection(text)} className="whitespace-pre-wrap break-words text-sm text-foreground">
        {text}
      </p>
    </div>
  );
}
