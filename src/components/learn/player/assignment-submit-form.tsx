'use client';

import { useMutation } from '@tanstack/react-query';
import { Paperclip, Send, X } from 'lucide-react';
import * as React from 'react';
import { Alert, Button, Label, Spinner, Textarea } from '@/components/ui';
import { createSubmission, isApiError, type AssignmentSubmission, type AssignmentView } from '@/lib/api';
import {
  acceptAttribute,
  acceptsFiles,
  acceptsText,
  ASSIGNMENT_BODY_MAX_LENGTH,
  formatFileSize,
  formatKb,
  submitErrorMessage,
  validateAssignmentDraft,
  validateAssignmentFiles,
} from '@/lib/api/assignments';
import { sessionHttp } from '@/lib/session';
import { ACADEMY_ASSIGNMENT_LABELS, type AssignmentLabels, fillLabel } from './assignment-labels';

export interface AssignmentSubmitFormProps {
  lessonId: string;
  view: AssignmentView;
  onSubmitted: () => void;
  onStale: () => void;
  labels?: AssignmentLabels;
}

const DIGITS = 'ar-EG-u-nu-latn';

function sameFile(a: File, b: File): boolean {
  return a.name === b.name && a.size === b.size && a.lastModified === b.lastModified;
}

export function AssignmentSubmitForm({
  lessonId,
  view,
  onSubmitted,
  onStale,
  labels = ACADEMY_ASSIGNMENT_LABELS,
}: AssignmentSubmitFormProps) {
  const { assignment } = view;
  const text = acceptsText(assignment.submissionMode);
  const withFiles = acceptsFiles(assignment.submissionMode);
  const bodyId = React.useId();
  const filesId = React.useId();
  const fileInput = React.useRef<HTMLInputElement>(null);

  const [body, setBody] = React.useState('');
  const [files, setFiles] = React.useState<File[]>([]);
  const [error, setError] = React.useState<string | null>(null);

  const submit = useMutation<AssignmentSubmission, unknown, void>({
    mutationFn: () =>
      createSubmission(sessionHttp, lessonId, {
        body: text ? body : undefined,
        files: withFiles ? files : undefined,
      }),
    onSuccess: () => {
      setBody('');
      setFiles([]);
      setError(null);
      onSubmitted();
    },
    onError: (err) => {
      if (!isApiError(err)) {
        setError(labels.form.submitError);
        return;
      }
      const mapped = submitErrorMessage(err);
      setError(mapped ?? err.userMessage);
      if (err.status === 409 || err.code.startsWith('ASSIGNMENT_')) onStale();
    },
  });

  const pickFiles = (event: React.ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (picked.length === 0) return;
    const next = [...files, ...picked.filter((file) => !files.some((kept) => sameFile(kept, file)))];
    const problem = validateAssignmentFiles(next, assignment);
    setError(problem);
    if (!problem) setFiles(next);
  };

  const removeFile = (file: File) => {
    setFiles((current) => current.filter((kept) => kept !== file));
    setError(null);
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submit.isPending) return;
    const problem = validateAssignmentDraft({ body, files }, assignment);
    setError(problem);
    if (!problem) submit.mutate();
  };

  const attempt = (view.attemptsUsed + 1).toLocaleString(DIGITS);
  const attemptLabel =
    view.attemptsLeft === null
      ? fillLabel(labels.form.attemptUnlimited, { attempt })
      : fillLabel(labels.form.attemptOf, {
          attempt,
          total: (view.attemptsUsed + view.attemptsLeft).toLocaleString(DIGITS),
        });

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5"
      aria-busy={submit.isPending}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-bold text-brand-700">
          {view.latest ? labels.form.resubmitTitle : labels.form.submitTitle}
        </h2>
        <span className="text-xs text-muted-foreground">{attemptLabel}</span>
      </div>

      {view.isLateNow && (
        <Alert variant="warning" title={labels.badge.deadlinePassed}>
          {labels.form.lateBody}
        </Alert>
      )}

      {text && (
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={bodyId}>{labels.form.answer}</Label>
          <Textarea
            id={bodyId}
            value={body}
            onChange={(event) => setBody(event.target.value)}
            rows={8}
            maxLength={ASSIGNMENT_BODY_MAX_LENGTH}
            disabled={submit.isPending}
          />
          <span className="self-end text-xs text-muted-foreground">
            {body.length.toLocaleString(DIGITS)} / {ASSIGNMENT_BODY_MAX_LENGTH.toLocaleString(DIGITS)}
          </span>
        </div>
      )}

      {withFiles && (
        <div className="flex flex-col gap-2">
          <Label htmlFor={filesId}>{labels.form.files}</Label>
          <p className="text-xs text-muted-foreground">
            {fillLabel(labels.form.fileRules, {
              extensions: assignment.allowedExtensions.join(labels.form.listSeparator),
              count: assignment.maxFiles.toLocaleString(DIGITS),
              unit: assignment.maxFiles === 1 ? labels.form.fileUnitSingular : labels.form.fileUnitPlural,
              size: formatKb(assignment.maxFileKb),
            })}
          </p>
          <input
            ref={fileInput}
            id={filesId}
            type="file"
            multiple={assignment.maxFiles > 1}
            accept={acceptAttribute(assignment.allowedExtensions)}
            onChange={pickFiles}
            disabled={submit.isPending || files.length >= assignment.maxFiles}
            className="sr-only"
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="self-start"
            onClick={() => fileInput.current?.click()}
            disabled={submit.isPending || files.length >= assignment.maxFiles}
          >
            <Paperclip aria-hidden />
            {labels.form.chooseFiles}
          </Button>
          {files.length > 0 && (
            <ul className="flex flex-col gap-1.5">
              {files.map((file) => (
                <li
                  key={`${file.name}:${file.size}:${file.lastModified}`}
                  className="flex items-center gap-2 rounded-lg bg-surface-2 px-3 py-2 text-sm"
                >
                  <span className="min-w-0 flex-1 truncate">{file.name}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">{formatFileSize(file.size)}</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    aria-label={fillLabel(labels.form.removeFile, { name: file.name })}
                    onClick={() => removeFile(file)}
                    disabled={submit.isPending}
                  >
                    <X aria-hidden />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {error && (
        <Alert variant="danger">
          {error}
        </Alert>
      )}

      <Button type="submit" className="self-start" disabled={submit.isPending}>
        {submit.isPending ? <Spinner size="sm" /> : <Send aria-hidden />}
        {submit.isPending ? labels.form.sending : labels.form.submit}
      </Button>
    </form>
  );
}
