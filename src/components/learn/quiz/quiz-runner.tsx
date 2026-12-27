'use client';

import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  RotateCw,
  TimerOff,
  Timer,
  XCircle,
} from 'lucide-react';
import * as React from 'react';
import { usePlayerContext } from '@/components/learn/player';
import {
  Alert,
  Badge,
  Button,
  Checkbox,
  Input,
  Label,
  Progress,
  RadioGroup,
  RadioGroupItem,
  Skeleton,
  Spinner,
  Textarea,
} from '@/components/ui';
import {
  isApiError,
  type Quiz,
  type QuizQuestion,
  type QuizResult,
} from '@/lib/api';
import { useQuiz, useQuizResults, useSaveQuizProgress, useSubmitQuiz } from '@/lib/api/queries';
import {
  ACADEMY_QUIZ_LABELS,
  pluralize,
  type QuizLabels,
  type QuizPlural,
} from './labels';
import { answersFromSaved, payloadFor, type AnswerMap } from './answers';
import {
  clearQuizDeadline,
  formatClock,
  readQuizDeadline,
  subscribeQuizDeadline,
  useQuizTimer,
  writeQuizDeadline,
} from './use-quiz-timer';

export interface QuizRunnerProps {
  lessonId: string;
  courseRef?: string;
  labels?: QuizLabels;
}

type AnswerState = 'empty' | 'partial' | 'answered';

const REVIEW_STEP = -1;

const SAVE_DELAY_MS = 800;

const noStoredDeadline = (): null => null;

export function QuizRunner({
  lessonId,
  courseRef,
  labels = ACADEMY_QUIZ_LABELS,
}: QuizRunnerProps) {
  const quizQuery = useQuiz(lessonId);
  const resultsQuery = useQuizResults(lessonId);
  const submit = useSubmitQuiz(lessonId, courseRef);
  const { refresh } = usePlayerContext();

  const [userStarted, setUserStarted] = React.useState(false);
  const [answers, setAnswers] = React.useState<AnswerMap>({});
  const [result, setResult] = React.useState<QuizResult | null>(null);
  const [step, setStep] = React.useState(0);
  const subscribeToDeadline = React.useCallback(
    (listener: () => void) => subscribeQuizDeadline(lessonId, listener),
    [lessonId],
  );
  const getDeadlineSnapshot = React.useCallback(
    () => readQuizDeadline(lessonId),
    [lessonId],
  );
  const storedDeadline = React.useSyncExternalStore(
    subscribeToDeadline,
    getDeadlineSnapshot,
    noStoredDeadline,
  );
  const [autoSubmitted, setAutoSubmitted] = React.useState(false);
  const [mountedAt] = React.useState(() => Date.now());

  const quiz = quizQuery.data;
  const questions = React.useMemo(() => quiz?.questions ?? [], [quiz]);

  // The server holds the attempt, so the answers and the clock both survive a reload.
  const savedAttempt = quiz?.attemptInProgress ?? null;
  const savedDeadline = savedAttempt?.expiresAt ? new Date(savedAttempt.expiresAt).getTime() : null;
  const deadline = savedDeadline ?? storedDeadline;

  const resumed =
    !userStarted &&
    !result &&
    quiz !== undefined &&
    (savedAttempt !== null ||
      (quiz.durationSeconds > 0 && quiz.canAttempt && deadline !== null && deadline > mountedAt));
  const started = userStarted || resumed;

  const seeded = React.useRef(false);
  const lastSaved = React.useRef('');
  const submittingRef = React.useRef(false);

  React.useEffect(() => {
    if (seeded.current || !savedAttempt) return;
    seeded.current = true;

    const restored = answersFromSaved(questions, savedAttempt.answers);
    setAnswers(restored);
    lastSaved.current = JSON.stringify(payloadFor(questions, restored));
  }, [questions, savedAttempt]);

  const { mutate: saveProgress, isPending: saving } = useSaveQuizProgress(lessonId);

  React.useEffect(() => {
    if (!started || result || saving) return;

    const payload = payloadFor(questions, answers);
    const snapshot = JSON.stringify(payload);

    if (snapshot === lastSaved.current) return;

    const timer = window.setTimeout(() => {
      if (submittingRef.current) return;
      lastSaved.current = snapshot;
      saveProgress(payload);
    }, SAVE_DELAY_MS);

    return () => window.clearTimeout(timer);
  }, [answers, questions, result, saveProgress, saving, started]);

  const setAnswer = React.useCallback((questionId: string, value: string | string[]) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  }, []);

  const handleSubmit = React.useCallback(
    (auto = false) => {
      if (!quiz || submittingRef.current) return;
      submittingRef.current = true;
      if (auto) setAutoSubmitted(true);

      submit.mutate(payloadFor(quiz.questions, answers), {
        onSuccess: (graded) => {
          setResult(graded);
          clearQuizDeadline(lessonId);
          void refresh();
        },
        onError: () => {
          submittingRef.current = false;
        },
      });
    },
    [answers, lessonId, quiz, refresh, submit],
  );

  const [expired, setExpired] = React.useState(false);
  const handleExpire = React.useCallback(() => {
    setExpired(true);
    handleSubmit(true);
  }, [handleSubmit]);

  const beginAttempt = React.useCallback(() => {
    if (!quiz) return;
    submittingRef.current = false;
    setExpired(false);
    setAutoSubmitted(false);
    setStep(0);
    if (quiz.durationSeconds > 0) {
      const next = Date.now() + quiz.durationSeconds * 1000;
      writeQuizDeadline(lessonId, next);
    } else {
      clearQuizDeadline(lessonId);
    }
    setUserStarted(true);
  }, [lessonId, quiz]);

  const retake = React.useCallback(() => {
    setResult(null);
    setAnswers({});
    beginAttempt();
  }, [beginAttempt]);

  React.useEffect(() => {
    if (!quiz || userStarted || result) return;
    const stored = readQuizDeadline(lessonId);
    if (
      stored !== null &&
      (stored <= Date.now() || quiz.durationSeconds <= 0 || !quiz.canAttempt)
    ) {
      clearQuizDeadline(lessonId);
    }
  }, [lessonId, quiz, userStarted, result]);

  if (quizQuery.isPending) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-8 w-2/3 rounded-lg" />
        <Skeleton className="h-32 w-full rounded-xl" />
        <Skeleton className="h-32 w-full rounded-xl" />
      </div>
    );
  }

  if (quizQuery.isError && !quizQuery.data) {
    const error = quizQuery.error;
    const notEnrolled = isApiError(error) && error.status === 403;
    const missing = isApiError(error) && error.status === 404;
    return (
      <div className="flex flex-col gap-3">
        <Alert
          variant={notEnrolled || missing ? 'warning' : 'danger'}
          title={missing ? labels.errors.notFoundTitle : labels.errors.openFailedTitle}
        >
          {notEnrolled
            ? labels.errors.notEnrolled
            : missing
              ? labels.errors.notFound
              : isApiError(error)
                ? error.userMessage
                : labels.errors.network}
        </Alert>
        {!missing && !notEnrolled && (
          <Button
            variant="outline"
            className="self-start"
            onClick={() => void quizQuery.refetch()}
            disabled={quizQuery.isFetching}
            aria-busy={quizQuery.isFetching}
          >
            {quizQuery.isFetching ? <Spinner size="sm" /> : <RotateCw className="size-4" aria-hidden />}
            {labels.actions.retry}
          </Button>
        )}
      </div>
    );
  }

  if (!quiz) {
    return (
      <Alert variant="warning" title={labels.states.unavailableTitle}>
        {labels.states.unavailableBody}
      </Alert>
    );
  }

  if (questions.length === 0) {
    return (
      <Alert variant="warning" title={labels.states.emptyTitle}>
        {labels.states.emptyBody}
      </Alert>
    );
  }

  if (result) {
    return (
      <QuizResultPanel
        quiz={quiz}
        result={result}
        questions={questions}
        answers={answers}
        autoSubmitted={autoSubmitted}
        canRetake={quiz.attemptLimit === 0 || quiz.attemptsUsed + 1 < quiz.attemptLimit}
        onRetake={retake}
        labels={labels}
      />
    );
  }

  const previousAttempts = resultsQuery.data ?? [];
  const best = previousAttempts.reduce<QuizResult | null>(
    (acc, attempt) => (!acc || attempt.percentage > acc.percentage ? attempt : acc),
    null,
  );

  if (!started) {
    return (
      <div className="flex flex-col gap-5">
        <QuizSummary quiz={quiz} labels={labels} />

        {best && (
          <Alert
            variant={best.passed ? 'success' : 'info'}
            title={best.passed ? labels.best.passedTitle : labels.best.title}
          >
            {interpolate(labels.best.score, { score: formatPercent(best.percentage, labels) })}
            {best.passed ? labels.best.passedSuffix : labels.best.failedSuffix}
          </Alert>
        )}

        {quiz.canAttempt ? (
          <div className="flex flex-col gap-3">
            {quiz.durationSeconds > 0 && (
              <Alert variant="info" title={labels.timed.title}>
                {interpolate(labels.timed.body, {
                  start: labels.actions.start,
                  duration: formatDuration(quiz.durationSeconds, labels),
                })}
              </Alert>
            )}
            <Button className="self-start" onClick={beginAttempt}>
              {labels.actions.start}
            </Button>
          </div>
        ) : (
          <Alert variant="warning" title={labels.locked.title}>
            {quiz.attemptLimit > 0
              ? interpolate(labels.locked.exhausted, {
                  used: formatNumber(quiz.attemptsUsed, labels),
                  limit: formatNumber(quiz.attemptLimit, labels),
                })
              : labels.locked.unavailable}
          </Alert>
        )}

        {previousAttempts.length > 0 && <AttemptHistory attempts={previousAttempts} labels={labels} />}
      </div>
    );
  }

  if (expired) {
    return (
      <div className="flex flex-col gap-4">
        <Alert variant="warning" title={labels.expired.title}>
          {submit.isError ? labels.expired.failed : labels.expired.sent}
        </Alert>
        {submit.isPending && (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Spinner size="sm" /> {labels.expired.sending}
          </p>
        )}
        {submit.isError && (
          <>
            <Alert variant="danger" title={labels.errors.submitTitle}>
              {isApiError(submit.error)
                ? submit.error.userMessage
                : labels.errors.submitExpiredFallback}
            </Alert>
            <Button className="self-start" onClick={() => handleSubmit(true)}>
              <RotateCw className="size-4" aria-hidden />
              {labels.actions.resubmit}
            </Button>
          </>
        )}
      </div>
    );
  }

  const answered = questions.filter((q) => answerState(q, answers[q.id]) === 'answered').length;
  const current = step === REVIEW_STEP ? null : questions[step];

  return (
    <div className="flex flex-col gap-5">
      <QuizStatusBar
        quiz={quiz}
        deadline={deadline}
        onExpire={handleExpire}
        position={step === REVIEW_STEP ? questions.length : step + 1}
        total={questions.length}
        answered={answered}
        onReview={() => setStep(REVIEW_STEP)}
        reviewing={step === REVIEW_STEP}
        labels={labels}
      />

      {resumed && (
        <Alert variant="warning" title={labels.resumed.title}>
          {labels.resumed.body}
        </Alert>
      )}

      <QuestionNavigator
        questions={questions}
        answers={answers}
        step={step}
        onJump={setStep}
        labels={labels}
      />

      <form
        className="flex flex-col gap-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (step === REVIEW_STEP) handleSubmit(false);
        }}
      >
        {current ? (
          <div className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
            <QuestionField
              question={current}
              index={step}
              value={answers[current.id]}
              onChange={(value) => setAnswer(current.id, value)}
              labels={labels}
            />
          </div>
        ) : (
          <ReviewPanel
            questions={questions}
            answers={answers}
            onJump={setStep}
            labels={labels}
          />
        )}

        {submit.isError && (
          <Alert variant="danger" title={labels.errors.submitTitle}>
            {isApiError(submit.error)
              ? submit.error.userMessage
              : labels.errors.submitFallback}
          </Alert>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <Button
            type="button"
            variant="outline"
            disabled={step === 0}
            onClick={() => setStep((s) => (s === REVIEW_STEP ? questions.length - 1 : Math.max(0, s - 1)))}
          >
            <ChevronRight className="size-4" aria-hidden />
            {labels.actions.previous}
          </Button>

          {step !== REVIEW_STEP && step < questions.length - 1 && (
            <Button type="button" variant="outline" onClick={() => setStep((s) => s + 1)}>
              {labels.actions.next}
              <ChevronLeft className="size-4" aria-hidden />
            </Button>
          )}

          {step !== REVIEW_STEP && step === questions.length - 1 && (
            <Button type="button" onClick={() => setStep(REVIEW_STEP)}>
              <ClipboardList className="size-4" aria-hidden />
              {labels.actions.reviewAnswers}
            </Button>
          )}

          {step === REVIEW_STEP && (
            <Button type="submit" disabled={submit.isPending} aria-busy={submit.isPending}>
              {submit.isPending ? <Spinner size="sm" /> : null}
              {submit.isPending ? labels.actions.grading : labels.actions.submit}
            </Button>
          )}
        </div>

        <p className="text-xs text-muted-foreground">{labels.notice.noSave}</p>
      </form>
    </div>
  );
}

function QuizSummary({ quiz, labels }: { quiz: Quiz; labels: QuizLabels }) {
  const remaining = quiz.attemptLimit === 0 ? null : Math.max(0, quiz.attemptLimit - quiz.attemptsUsed);
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <Badge variant="neutral">
        {formatCount(labels.summary.questions, quiz.questionCount ?? quiz.questions.length, labels)}
      </Badge>
      <Badge variant="neutral">
        {interpolate(labels.summary.totalMarks, { total: formatNumber(quiz.totalMarks, labels) })}
      </Badge>
      {quiz.durationSeconds > 0 && (
        <Badge variant="neutral">
          {interpolate(labels.summary.duration, { duration: formatDuration(quiz.durationSeconds, labels) })}
        </Badge>
      )}
      {quiz.passMark > 0 && (
        <Badge variant="neutral">
          {interpolate(labels.summary.passMark, { passMark: formatNumber(quiz.passMark, labels) })}
        </Badge>
      )}
      <Badge variant="neutral">
        {remaining === null
          ? interpolate(labels.summary.unlimitedAttempts, { used: formatNumber(quiz.attemptsUsed, labels) })
          : interpolate(labels.summary.attempts, {
              used: formatNumber(quiz.attemptsUsed, labels),
              limit: formatNumber(quiz.attemptLimit, labels),
            })}
      </Badge>
    </div>
  );
}

function QuizStatusBar({
  quiz,
  deadline,
  onExpire,
  position,
  total,
  answered,
  onReview,
  reviewing,
  labels,
}: {
  quiz: Quiz;
  deadline: number | null;
  onExpire: () => void;
  position: number;
  total: number;
  answered: number;
  onReview: () => void;
  reviewing: boolean;
  labels: QuizLabels;
}) {
  const timer = useQuizTimer({
    deadline,
    durationSeconds: quiz.durationSeconds,
    onExpire,
  });
  const seconds = timer.remainingSeconds;
  const urgency =
    seconds === null
      ? 'none'
      : seconds <= 60 || timer.fraction <= 0.1
        ? 'danger'
        : timer.fraction <= 0.25
          ? 'warning'
          : 'none';

  return (
    <div className="sticky top-20 z-10 flex flex-col gap-3 rounded-2xl border border-border bg-card/95 p-3 shadow-sm backdrop-blur sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <Badge variant="outline">
            {interpolate(labels.status.position, {
              position: formatNumber(position, labels),
              total: formatNumber(total, labels),
            })}
          </Badge>
          <Badge variant={answered === total ? 'success' : 'neutral'}>
            {interpolate(labels.status.answered, {
              answered: formatNumber(answered, labels),
              total: formatNumber(total, labels),
            })}
          </Badge>
          <Badge variant="neutral">
            {interpolate(labels.status.totalMarks, { total: formatNumber(quiz.totalMarks, labels) })}
          </Badge>
          {quiz.passMark > 0 && (
            <Badge variant="neutral">
              {interpolate(labels.status.passMark, { passMark: formatNumber(quiz.passMark, labels) })}
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-2">
          {seconds === null ? (
            <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <TimerOff className="size-4" aria-hidden />
              {labels.status.noTimer}
            </span>
          ) : (
            <span
              role="timer"
              aria-live="off"
              aria-label={interpolate(labels.status.timerAria, { time: formatClock(seconds) })}
              className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold tabular-nums ${
                urgency === 'danger'
                  ? 'bg-danger-subtle text-danger'
                  : urgency === 'warning'
                    ? 'bg-warning-subtle text-warning'
                    : 'bg-surface-2 text-foreground'
              }`}
            >
              <Timer className="size-4" aria-hidden />
              <span dir="ltr">{formatClock(seconds)}</span>
            </span>
          )}
          {!reviewing && (
            <Button type="button" variant="ghost" size="sm" onClick={onReview}>
              <ClipboardList className="size-4" aria-hidden />
              {labels.actions.review}
            </Button>
          )}
        </div>
      </div>

      <Progress
        value={(answered / Math.max(1, total)) * 100}
        aria-label={labels.status.progressAria}
      />

      {urgency === 'danger' && seconds !== null && (
        <p className="text-xs font-medium text-danger">{labels.status.nearEnd}</p>
      )}
    </div>
  );
}

function QuestionNavigator({
  questions,
  answers,
  step,
  onJump,
  labels,
}: {
  questions: QuizQuestion[];
  answers: AnswerMap;
  step: number;
  onJump: (index: number) => void;
  labels: QuizLabels;
}) {
  return (
    <nav aria-label={labels.navigator.aria}>
      <ul className="flex flex-wrap gap-2">
        {questions.map((question, index) => {
          const state = answerState(question, answers[question.id]);
          const isCurrent = index === step;
          return (
            <li key={question.id}>
              <button
                type="button"
                onClick={() => onJump(index)}
                aria-current={isCurrent ? 'true' : undefined}
                aria-label={interpolate(labels.navigator.questionAria, {
                  number: formatNumber(index + 1, labels),
                  state:
                    state === 'answered'
                      ? labels.navigator.answered
                      : state === 'partial'
                        ? labels.navigator.partial
                        : labels.navigator.empty,
                })}
                className={`size-9 rounded-lg border text-sm font-medium tabular-nums transition-colors ${
                  isCurrent ? 'ring-2 ring-ring ring-offset-2 ring-offset-background ' : ''
                }${
                  state === 'answered'
                    ? 'border-success bg-success-subtle text-success'
                    : state === 'partial'
                      ? 'border-warning bg-warning-subtle text-warning'
                      : 'border-border bg-background text-muted-foreground hover:bg-surface-2'
                }`}
              >
                {formatNumber(index + 1, labels)}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function ReviewPanel({
  questions,
  answers,
  onJump,
  labels,
}: {
  questions: QuizQuestion[];
  answers: AnswerMap;
  onJump: (index: number) => void;
  labels: QuizLabels;
}) {
  const unanswered = questions.filter((q) => answerState(q, answers[q.id]) !== 'answered');

  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
      <div>
        <h2 className="text-base font-bold text-foreground">{labels.review.title}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{labels.review.intro}</p>
      </div>

      {unanswered.length > 0 ? (
        <Alert
          variant="warning"
          title={formatCount(labels.review.unansweredTitle, unanswered.length, labels)}
        >
          {labels.review.unansweredBody}
        </Alert>
      ) : (
        <Alert variant="success" title={labels.review.allAnsweredTitle}>
          {labels.review.allAnsweredBody}
        </Alert>
      )}

      <ol className="flex flex-col gap-2">
        {questions.map((question, index) => {
          const state = answerState(question, answers[question.id]);
          return (
            <li key={question.id}>
              <button
                type="button"
                onClick={() => onJump(index)}
                className="flex w-full items-start gap-3 rounded-xl border border-border p-3 text-start transition-colors hover:bg-surface-2"
              >
                <span className="mt-0.5 shrink-0 text-sm font-semibold tabular-nums text-muted-foreground">
                  {formatNumber(index + 1, labels)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm text-foreground">{question.prompt}</span>
                  <span className="mt-1 block text-xs text-muted-foreground">
                    {formatAnswer(answers[question.id], labels) || labels.review.noAnswer}
                  </span>
                </span>
                <Badge
                  variant={state === 'answered' ? 'success' : state === 'partial' ? 'warning' : 'neutral'}
                >
                  {state === 'answered'
                    ? labels.review.badgeAnswered
                    : state === 'partial'
                      ? labels.review.badgePartial
                      : labels.review.badgeEmpty}
                </Badge>
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function QuestionField({
  question,
  index,
  value,
  onChange,
  labels,
}: {
  question: QuizQuestion;
  index: number;
  value: string | string[] | undefined;
  onChange: (value: string | string[]) => void;
  labels: QuizLabels;
}) {
  const prompt = (
    <p className="mb-3 font-semibold text-foreground">
      <span className="me-2 text-muted-foreground">{formatNumber(index + 1, labels)}.</span>
      {question.prompt}
    </p>
  );

  if (question.type === 'multiple_choice') {
    const selected = Array.isArray(value) ? value : [];
    return (
      <fieldset>
        <legend className="sr-only">{question.prompt}</legend>
        {prompt}
        <p className="mb-2 text-xs text-muted-foreground">{labels.question.multipleHint}</p>
        <div className="flex flex-col gap-2">
          {question.options.map((option) => (
            <label key={option} className="flex items-center gap-2 text-sm text-foreground">
              <Checkbox
                checked={selected.includes(option)}
                onCheckedChange={(checked) =>
                  onChange(
                    checked
                      ? [...selected, option]
                      : selected.filter((o) => o !== option),
                  )
                }
              />
              {option}
            </label>
          ))}
        </div>
      </fieldset>
    );
  }

  if (question.type === 'single_choice') {
    return (
      <fieldset>
        <legend className="sr-only">{question.prompt}</legend>
        {prompt}
        <RadioGroup
          value={typeof value === 'string' ? value : ''}
          onValueChange={(next) => onChange(next)}
          className="flex flex-col gap-2"
        >
          {question.options.map((option) => (
            <label key={option} className="flex items-center gap-2 text-sm text-foreground">
              <RadioGroupItem value={option} />
              {option}
            </label>
          ))}
        </RadioGroup>
      </fieldset>
    );
  }

  if (question.type === 'fill_in_the_blank') {
    const values = Array.isArray(value) ? value : [];
    const blanks = Math.max(1, question.numberOfOptions || question.options.length || 1);
    return (
      <div>
        {prompt}
        <p className="mb-2 text-xs text-muted-foreground">{labels.question.fillHint}</p>
        <div className="flex flex-col gap-2">
          {Array.from({ length: blanks }, (_, i) => (
            <div key={i} className="flex items-center gap-2">
              <Label htmlFor={`q${question.id}-b${i}`} className="w-16 shrink-0 text-xs text-muted-foreground">
                {interpolate(labels.question.blank, { number: formatNumber(i + 1, labels) })}
              </Label>
              <Input
                id={`q${question.id}-b${i}`}
                value={values[i] ?? ''}
                onChange={(e) => {
                  const next = Array.from({ length: blanks }, (_, j) => values[j] ?? '');
                  next[i] = e.target.value;
                  onChange(next);
                }}
              />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div>
      {prompt}
      <p className="mb-2 text-xs text-muted-foreground">{labels.question.manualHint}</p>
      <Textarea
        value={typeof value === 'string' ? value : ''}
        onChange={(e) => onChange(e.target.value)}
        rows={4}
      />
    </div>
  );
}

function QuizResultPanel({
  quiz,
  result,
  questions,
  answers,
  autoSubmitted,
  canRetake,
  onRetake,
  labels,
}: {
  quiz: Quiz;
  result: QuizResult;
  questions: QuizQuestion[];
  answers: AnswerMap;
  autoSubmitted: boolean;
  canRetake: boolean;
  onRetake: () => void;
  labels: QuizLabels;
}) {
  const correct = new Set(result.correctQuestionIds);

  const graded: AnswerMap = React.useMemo(() => {
    const map: AnswerMap = { ...answers };
    for (const saved of result.answers) map[saved.questionId] = saved.answer;
    return map;
  }, [answers, result.answers]);

  const passPercent =
    quiz.passMark > 0 && quiz.totalMarks > 0 ? (quiz.passMark / quiz.totalMarks) * 100 : 0;

  return (
    <div className="flex flex-col gap-5">
      {autoSubmitted && (
        <Alert variant="warning" title={labels.result.autoTitle}>
          {labels.result.autoBody}
        </Alert>
      )}

      <div
        className={`flex flex-col gap-3 rounded-2xl border p-5 ${
          result.passed ? 'border-success bg-success-subtle' : 'border-border bg-surface'
        }`}
      >
        <div className="flex items-center gap-2">
          {result.passed ? (
            <CheckCircle2 className="size-6 text-success" aria-hidden />
          ) : (
            <AlertCircle className="size-6 text-muted-foreground" aria-hidden />
          )}
          <h2 className="text-lg font-bold text-foreground">
            {result.passed ? labels.result.passedTitle : labels.result.failedTitle}
          </h2>
        </div>

        <div className="flex flex-col gap-2">
          <Progress
            value={result.percentage}
            indicatorClassName={result.passed ? 'bg-success' : 'bg-danger'}
            aria-label={labels.result.scoreAria}
          />
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <Badge variant={result.passed ? 'success' : 'danger'}>
              {formatPercent(result.percentage, labels)}
            </Badge>
            <span className="text-muted-foreground">
              {interpolate(labels.result.scoreOf, {
                score: formatNumber(result.score, labels),
                total: formatNumber(quiz.totalMarks, labels),
              })}
            </span>
            {passPercent > 0 && (
              <span className="text-muted-foreground">
                {interpolate(labels.result.percentagePassMark, {
                  passMark: formatNumber(quiz.passMark, labels),
                  percent: formatPercent(passPercent, labels),
                })}
              </span>
            )}
          </div>
        </div>

        <p className="text-sm text-muted-foreground">
          {interpolate(labels.result.correctCount, {
            correct: formatNumber(result.correctCount, labels),
            total: formatNumber(result.totalQuestions, labels),
          })}
        </p>
        <p className="text-xs text-muted-foreground">{labels.result.recorded}</p>
      </div>

      <ol className="flex flex-col gap-3">
        {questions.map((question, index) => {
          const isCorrect = correct.has(question.id);
          const given = graded[question.id];
          return (
            <li
              key={question.id}
              className={`rounded-xl border p-4 ${
                question.type === 'plain_text'
                  ? 'border-border bg-card'
                  : isCorrect
                    ? 'border-success bg-success-subtle'
                    : 'border-danger bg-danger-subtle'
              }`}
            >
              <div className="flex items-start gap-2">
                {question.type === 'plain_text' ? (
                  <AlertCircle className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
                ) : isCorrect ? (
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
                ) : (
                  <XCircle className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden />
                )}
                <div className="min-w-0">
                  <p className="font-medium text-foreground">
                    <span className="me-2 text-muted-foreground">{formatNumber(index + 1, labels)}.</span>
                    {question.prompt}
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {interpolate(labels.result.yourAnswer, { answer: formatAnswer(given, labels) || '—' })}
                  </p>
                </div>
              </div>
            </li>
          );
        })}
      </ol>

      {canRetake ? (
        <Button variant="outline" className="self-start" onClick={onRetake}>
          <RotateCw className="size-4" aria-hidden />
          {labels.actions.retry}
        </Button>
      ) : (
        <Alert variant="info" title={labels.result.noAttemptsTitle}>
          {labels.result.noAttemptsBody}
        </Alert>
      )}
    </div>
  );
}

function AttemptHistory({ attempts, labels }: { attempts: QuizResult[]; labels: QuizLabels }) {
  const sorted = [...attempts].sort(
    (a, b) => new Date(b.submittedAt ?? 0).getTime() - new Date(a.submittedAt ?? 0).getTime(),
  );
  return (
    <section className="rounded-2xl border border-border bg-card p-4 shadow-sm">
      <h2 className="mb-3 text-base font-bold text-foreground">{labels.history.title}</h2>
      <ul className="flex flex-col gap-2">
        {sorted.map((attempt) => (
          <li
            key={attempt.id}
            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-sm"
          >
            <span className="text-muted-foreground">
              {attempt.submittedAt
                ? new Date(attempt.submittedAt).toLocaleDateString(labels.format.dateLocale, {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric',
                  })
                : '—'}
            </span>
            <span className="flex items-center gap-2">
              <span className="text-foreground">{formatPercent(attempt.percentage, labels)}</span>
              <Badge variant={attempt.passed ? 'success' : 'neutral'}>
                {attempt.passed ? labels.history.passed : labels.history.failed}
              </Badge>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function interpolate(template: string, values: Record<string, string>): string {
  return Object.entries(values).reduce(
    (text, [key, value]) => text.replace(`{${key}}`, value),
    template,
  );
}

function formatNumber(value: number, labels: QuizLabels): string {
  return value.toLocaleString(labels.format.numberLocale);
}

function formatCount(forms: QuizPlural, count: number, labels: QuizLabels): string {
  return pluralize(forms, count).replace('{count}', formatNumber(count, labels));
}

function formatPercent(value: number, labels: QuizLabels): string {
  return `${formatNumber(Math.round(value), labels)}%`;
}

function formatDuration(seconds: number, labels: QuizLabels): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.round((seconds % 3600) / 60);
  if (hours > 0 && minutes > 0) {
    return interpolate(labels.duration.hoursAndMinutes, {
      hours: formatCount(labels.duration.hour, hours, labels),
      minutes: formatCount(labels.duration.minute, minutes, labels),
    });
  }
  if (hours > 0) return formatCount(labels.duration.hour, hours, labels);
  return formatCount(labels.duration.minute, Math.max(1, minutes), labels);
}

function formatAnswer(value: string | string[] | undefined, labels: QuizLabels): string {
  if (Array.isArray(value)) return value.filter(Boolean).join(labels.format.listSeparator);
  return value ?? '';
}

function answerState(question: QuizQuestion, value: string | string[] | undefined): AnswerState {
  if (question.type === 'fill_in_the_blank') {
    const blanks = Math.max(1, question.numberOfOptions || question.options.length || 1);
    const values = Array.isArray(value) ? value : [];
    const filled = Array.from({ length: blanks }, (_, i) => (values[i] ?? '').trim()).filter(Boolean).length;
    if (filled === 0) return 'empty';
    return filled === blanks ? 'answered' : 'partial';
  }
  if (question.type === 'multiple_choice') {
    return Array.isArray(value) && value.length > 0 ? 'answered' : 'empty';
  }
  return typeof value === 'string' && value.trim() !== '' ? 'answered' : 'empty';
}
