'use client';

import { Check, RotateCcw, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { telecomLandingMessages as m } from '@/lib/kids/messages/telecom-landing';
import {
  advanceRoutePath,
  initialRoutePath,
  isQuizAnswerCorrect,
  isRouteComplete,
  isRouteEdgeActive,
  nextRouteCandidates,
  sanitizeKidMessage,
  textToSignalRows,
  type RouteNodeId,
} from '@/lib/kids/telecom-landing';

export interface StationOneProps {
  message: string;
  completed: boolean;
  onSendMessage: (message: string) => void;
}

export function StationOne({ message, completed, onSendMessage }: StationOneProps) {
  const [draft, setDraft] = useState(message);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const clean = sanitizeKidMessage(draft);
    setDraft(clean);
    onSendMessage(clean);
  };

  const handlePickSuggestion = (suggestion: string) => {
    setDraft(suggestion);
    onSendMessage(suggestion);
  };

  return (
    <div className="telecom-card flex flex-col gap-4 p-6 md:p-7">
      <span className="w-fit rounded-full bg-[var(--telecom-s1)] px-3.5 py-1 text-xs font-extrabold text-[var(--neutral-950)]">
        {m.station1.badge}
      </span>
      <h3 className="text-[length:var(--font-size-h4)] font-extrabold text-[var(--neutral-950)]">
        {m.station1.title}
      </h3>
      <p className="text-sm leading-relaxed text-muted-foreground">{m.station1.body}</p>

      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <label htmlFor="telecom-kid-message" className="text-sm font-bold text-[var(--neutral-950)]">
          {m.station1.inputLabel}
        </label>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <input
            id="telecom-kid-message"
            type="text"
            maxLength={24}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder={m.station1.inputPlaceholder}
            className="min-h-[46px] flex-1 rounded-full border border-[var(--neutral-300)] bg-card px-5 text-base font-bold text-[var(--neutral-950)] focus:border-[var(--brand-600)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-200)]"
          />
          <button type="submit" className="telecom-btn-yellow min-h-[46px] w-full shrink-0 px-7 text-sm sm:w-auto">
            {m.station1.submit}
          </button>
        </div>
      </form>

      <div className="flex flex-wrap gap-2">
        {m.station1.suggestions.map((suggestion) => {
          const isSelected = draft.trim() === suggestion;
          return (
            <button
              key={suggestion}
              type="button"
              onClick={() => handlePickSuggestion(suggestion)}
              aria-pressed={isSelected}
              className={
                isSelected
                  ? 'min-h-[38px] rounded-full bg-[var(--brand-100)] px-4 text-sm font-bold text-[var(--brand-800)] ring-1 ring-[var(--brand-400)] transition-colors'
                  : 'min-h-[38px] rounded-full bg-[var(--neutral-100)] px-4 text-sm font-bold text-[var(--neutral-700)] transition-colors hover:bg-[var(--brand-100)]'
              }
            >
              {suggestion}
            </button>
          );
        })}
      </div>

      {completed && (
        <p role="status" className="text-sm font-bold text-[var(--telecom-success-text)]">
          {m.station1.success(message)}
        </p>
      )}
    </div>
  );
}

export interface StationTwoProps {
  message: string;
  completed: boolean;
  onComplete: () => void;
}

export function StationTwo({ message, completed, onComplete }: StationTwoProps) {
  const rows = textToSignalRows(message, 4);
  const [litRows, setLitRows] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    if (!isPlaying) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      const immediate = window.setTimeout(() => {
        setLitRows(rows.length);
        setIsPlaying(false);
        onComplete();
      }, 0);
      return () => window.clearTimeout(immediate);
    }

    if (litRows >= rows.length) {
      const done = window.setTimeout(() => {
        setIsPlaying(false);
        onComplete();
      }, 250);
      return () => window.clearTimeout(done);
    }

    const timer = window.setTimeout(() => {
      setLitRows((prev) => prev + 1);
    }, 320);
    return () => window.clearTimeout(timer);
  }, [isPlaying, litRows, rows.length, onComplete]);

  const handlePlay = () => {
    setLitRows(0);
    setIsPlaying(true);
  };

  return (
    <div className="telecom-card flex flex-col gap-4 p-6 md:p-7">
      <span className="w-fit rounded-full bg-[var(--telecom-s2)] px-3.5 py-1 text-xs font-extrabold text-[var(--neutral-950)]">
        {m.station2.badge}
      </span>
      <h3 className="text-[length:var(--font-size-h4)] font-extrabold text-[var(--neutral-950)]">
        {m.station2.title}
      </h3>
      <p className="text-sm leading-relaxed text-muted-foreground">{m.station2.body}</p>

      <div
        dir="rtl"
        className="flex flex-col gap-2.5 rounded-2xl bg-[var(--telecom-matrix-bg)] p-4 md:p-5"
        aria-label="تمثيل الحروف بإشارات ضوئية"
      >
        {rows.map((row, rowIndex) => {
          const isRowLit = completed || rowIndex < litRows;
          return (
            <div key={`${row.char}-${rowIndex}`} className="flex items-center justify-between gap-3">
              <span className="w-6 text-center text-sm font-extrabold text-white">{row.char}</span>
              <div className="grid min-w-0 flex-1 grid-cols-8 items-center gap-1 sm:gap-2">
                {row.bits.map((bit, bitIndex) => {
                  const activeGlow = bit && isRowLit;
                  return (
                    <span
                      key={bitIndex}
                      className={
                        activeGlow
                          ? 'aspect-square w-full rounded-full border-2 border-[var(--telecom-matrix-on)] bg-[var(--telecom-matrix-on)] shadow-[0_0_10px_var(--accent-500)] transition-all duration-200'
                          : bit
                            ? 'aspect-square w-full rounded-full border-2 border-[var(--accent-600)]/70 bg-transparent transition-all duration-200'
                            : 'aspect-square w-full rounded-full border border-[var(--telecom-matrix-off-border)] bg-transparent'
                      }
                    />
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={handlePlay}
          disabled={isPlaying}
          className="telecom-btn-yellow min-h-[44px] px-7 text-sm disabled:opacity-75"
        >
          {isPlaying ? m.station2.playing : completed ? m.station2.replay : m.station2.cta}
        </button>
        {completed && (
          <p role="status" className="text-sm font-bold text-[var(--telecom-success-text)]">
            {m.station2.success}
          </p>
        )}
      </div>
    </div>
  );
}

interface GraphNodePosition {
  id: RouteNodeId;
  label: string;
  x: number;
  y: number;
}

const GRAPH_NODES: readonly GraphNodePosition[] = [
  { id: 'start', label: m.station3.startNode, x: 56, y: 110 },
  { id: '1', label: '1', x: 150, y: 46 },
  { id: '2', label: '2', x: 150, y: 174 },
  { id: '3', label: '3', x: 262, y: 46 },
  { id: '4', label: '4', x: 262, y: 174 },
  { id: 'end', label: m.station3.endNode, x: 356, y: 110 },
];

const GRAPH_EDGES: readonly [RouteNodeId, RouteNodeId][] = [
  ['start', '1'],
  ['start', '2'],
  ['1', '3'],
  ['1', '4'],
  ['2', '3'],
  ['2', '4'],
  ['3', 'end'],
  ['4', 'end'],
];

const NODE_COORDS = new Map(GRAPH_NODES.map((node) => [node.id, { x: node.x, y: node.y }]));

export interface StationThreeProps {
  message: string;
  onComplete: () => void;
}

export function StationThree({ message, onComplete }: StationThreeProps) {
  const [path, setPath] = useState<RouteNodeId[]>(initialRoutePath);
  const candidates = nextRouteCandidates(path);
  const done = isRouteComplete(path);

  const handleSelectNode = (nodeId: RouteNodeId) => {
    const next = advanceRoutePath(path, nodeId);
    if (next.length === path.length) return;
    setPath(next);
    if (isRouteComplete(next)) {
      onComplete();
    }
  };

  const handleReset = () => {
    setPath(initialRoutePath());
  };

  return (
    <div className="telecom-card flex flex-col gap-4 p-6 md:p-7">
      <span className="w-fit rounded-full bg-[var(--telecom-s3)] px-3.5 py-1 text-xs font-extrabold text-[var(--neutral-950)]">
        {m.station3.badge}
      </span>
      <h3 className="text-[length:var(--font-size-h4)] font-extrabold text-[var(--neutral-950)]">
        {m.station3.title}
      </h3>
      <p className="text-sm leading-relaxed text-muted-foreground">{m.station3.body}</p>

      <div dir="ltr" className="relative overflow-hidden rounded-2xl bg-[var(--telecom-graph-bg)] p-4">
        <div className="relative mx-auto aspect-[412/220] w-full max-w-[412px]">
          <svg
            aria-hidden="true"
            viewBox="0 0 412 220"
            className="pointer-events-none absolute inset-0 size-full"
          >
            {GRAPH_EDGES.map(([from, to]) => {
              const a = NODE_COORDS.get(from);
              const b = NODE_COORDS.get(to);
              if (!a || !b) return null;
              const active = isRouteEdgeActive(path, from, to);
              return (
                <line
                  key={`${from}-${to}`}
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke={active ? 'var(--accent-600)' : 'var(--telecom-dot-line)'}
                  strokeWidth={active ? 5 : 3}
                  strokeDasharray={active ? undefined : '5 6'}
                  strokeLinecap="round"
                />
              );
            })}
          </svg>

          {GRAPH_NODES.map((node) => {
            const isVisited = path.includes(node.id);
            const isSelectable = candidates.includes(node.id);
            const isDestination = node.id === 'end';

            const colorClass = isVisited
              ? 'bg-[var(--accent-500)] text-[var(--neutral-950)] ring-4 ring-white shadow-md'
              : isSelectable
                ? 'bg-[var(--brand-700)] text-white ring-4 ring-white shadow-md hover:scale-105 cursor-pointer'
                : isDestination
                  ? 'bg-[var(--neutral-950)] text-white ring-4 ring-white shadow-sm'
                  : 'bg-[var(--neutral-400)]/75 text-white ring-4 ring-white';

            return (
              <button
                key={node.id}
                type="button"
                disabled={!isSelectable}
                onClick={() => handleSelectNode(node.id)}
                style={{
                  left: `${(node.x / 412) * 100}%`,
                  top: `${(node.y / 220) * 100}%`,
                }}
                className={`absolute flex size-11 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full text-xs font-extrabold transition-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] sm:size-12 sm:text-sm ${colorClass}`}
              >
                {node.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={handleReset}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full px-3 text-sm font-bold text-[var(--brand-800)] transition-colors hover:bg-[var(--brand-50)] focus-visible:outline-2 focus-visible:outline-[var(--ring)]"
        >
          <RotateCcw aria-hidden="true" className="size-4" />
          {m.station3.reset}
        </button>

        {done ? (
          <p role="status" className="text-sm font-bold text-[var(--telecom-success-text)]">
            {m.station3.success(message)}
          </p>
        ) : path.length > 1 ? (
          <p role="status" className="text-sm font-bold text-[var(--neutral-950)]">
            {m.station3.keepGoing}
          </p>
        ) : null}
      </div>
    </div>
  );
}

export interface StationFourProps {
  onComplete: () => void;
}

export function StationFour({ onComplete }: StationFourProps) {
  const questions = m.station4.questions;
  const [questionIndex, setQuestionIndex] = useState(0);
  const [wrongOption, setWrongOption] = useState<number | null>(null);
  const [finished, setFinished] = useState(false);

  const currentQuestion = questions[questionIndex];

  const handleSelectOption = (optionIndex: number) => {
    if (finished || !currentQuestion) return;

    if (isQuizAnswerCorrect(questionIndex, optionIndex)) {
      setWrongOption(null);
      if (questionIndex + 1 >= questions.length) {
        setFinished(true);
        onComplete();
      } else {
        setQuestionIndex((prev) => prev + 1);
      }
      return;
    }

    setWrongOption(optionIndex);
  };

  const handleRestart = () => {
    setQuestionIndex(0);
    setWrongOption(null);
    setFinished(false);
  };

  return (
    <div className="telecom-card flex flex-col gap-4 p-6 md:p-7">
      <span className="w-fit rounded-full bg-[var(--telecom-s4)] px-3.5 py-1 text-xs font-extrabold text-[var(--neutral-950)]">
        {m.station4.badge}
      </span>
      <h3 className="text-[length:var(--font-size-h4)] font-extrabold text-[var(--neutral-950)]">
        {m.station4.title}
      </h3>
      <p className="text-sm leading-relaxed text-muted-foreground">{m.station4.body}</p>

      {finished ? (
        <div className="flex flex-col items-start gap-3 pt-2" role="status">
          <div className="inline-flex items-center gap-2 text-lg font-extrabold text-[var(--neutral-950)]">
            <span className="inline-flex size-7 items-center justify-center rounded-full bg-[var(--accent-500)]">
              <Check aria-hidden="true" className="size-4 stroke-[3]" />
            </span>
            {m.station4.completedTitle}
          </div>
          <p className="text-sm font-medium text-muted-foreground">{m.station4.completedBody}</p>
          <button
            type="button"
            onClick={handleRestart}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[var(--brand-50)] px-5 text-sm font-bold text-[var(--brand-800)] transition-colors hover:bg-[var(--brand-100)]"
          >
            <RotateCcw aria-hidden="true" className="size-4" />
            {m.station4.playAgain}
          </button>
        </div>
      ) : currentQuestion ? (
        <div className="flex flex-col gap-3">
          <span className="text-xs font-bold text-muted-foreground">
            {m.station4.counter(questionIndex + 1, questions.length)}
          </span>
          <p className="text-base font-extrabold text-[var(--neutral-950)]">{currentQuestion.prompt}</p>

          <div className="flex flex-col gap-2.5">
            {currentQuestion.options.map((option, optionIndex) => {
              const isWrong = wrongOption === optionIndex;
              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => handleSelectOption(optionIndex)}
                  className={
                    isWrong
                      ? 'flex min-h-[48px] w-full items-center justify-between rounded-2xl border-2 border-[var(--telecom-wrong-border)] bg-[var(--telecom-wrong-bg)] px-4 text-start text-sm font-bold text-[var(--telecom-wrong-text)] transition-colors'
                      : 'flex min-h-[48px] w-full items-center justify-between rounded-2xl border border-[var(--neutral-200)] bg-card px-4 text-start text-sm font-bold text-[var(--neutral-950)] transition-colors hover:border-[var(--brand-400)] hover:bg-[var(--brand-50)] focus-visible:outline-2 focus-visible:outline-[var(--ring)]'
                  }
                >
                  <span>{option}</span>
                  {isWrong && <X aria-hidden="true" className="size-4 shrink-0" />}
                </button>
              );
            })}
          </div>

          {wrongOption !== null && (
            <p role="alert" className="text-sm font-bold text-[var(--telecom-wrong-text)]">
              {m.station4.wrongFeedback}
            </p>
          )}
        </div>
      ) : null}
    </div>
  );
}
