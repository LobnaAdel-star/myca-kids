'use client';

import * as React from 'react';

const TICK_MS = 500;

export interface QuizTimerState {
  remainingSeconds: number | null;
  expired: boolean;
  fraction: number;
}

export function useQuizTimer({
  deadline,
  durationSeconds,
  onExpire,
}: {
  deadline: number | null;
  durationSeconds: number;
  onExpire?: () => void;
}): QuizTimerState {
  const [now, setNow] = React.useState<number>(() => Date.now());

  const onExpireRef = React.useRef(onExpire);
  React.useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  React.useEffect(() => {
    if (deadline === null) return;

    let fired = false;
    const sync = () => {
      const t = Date.now();
      setNow(t);
      if (!fired && t >= deadline) {
        fired = true;
        onExpireRef.current?.();
      }
    };

    sync();
    const id = window.setInterval(sync, TICK_MS);
    const onWake = () => {
      sync();
    };
    document.addEventListener('visibilitychange', onWake);
    window.addEventListener('focus', onWake);
    window.addEventListener('pageshow', onWake);

    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onWake);
      window.removeEventListener('focus', onWake);
      window.removeEventListener('pageshow', onWake);
    };
  }, [deadline]);

  if (deadline === null) {
    return { remainingSeconds: null, expired: false, fraction: 1 };
  }

  const msLeft = Math.max(0, deadline - now);
  const total = durationSeconds > 0 ? durationSeconds * 1000 : 0;
  return {
    remainingSeconds: Math.ceil(msLeft / 1000),
    expired: msLeft <= 0,
    fraction: total > 0 ? Math.min(1, msLeft / total) : 1,
  };
}

const DEADLINE_KEY = 'lms:quiz-deadline:';

const deadlineListeners = new Map<string, Set<() => void>>();

function notifyDeadlineListeners(lessonId: string): void {
  deadlineListeners.get(lessonId)?.forEach((listener) => listener());
}

export function subscribeQuizDeadline(lessonId: string, listener: () => void): () => void {
  const listeners = deadlineListeners.get(lessonId) ?? new Set<() => void>();
  listeners.add(listener);
  deadlineListeners.set(lessonId, listeners);

  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) deadlineListeners.delete(lessonId);
  };
}

export function readQuizDeadline(lessonId: string): number | null {
  try {
    const raw = window.sessionStorage.getItem(DEADLINE_KEY + lessonId);
    if (!raw) return null;
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function writeQuizDeadline(lessonId: string, deadline: number): void {
  try {
    window.sessionStorage.setItem(DEADLINE_KEY + lessonId, String(deadline));
  } catch {
  }
  notifyDeadlineListeners(lessonId);
}

export function clearQuizDeadline(lessonId: string): void {
  try {
    window.sessionStorage.removeItem(DEADLINE_KEY + lessonId);
  } catch {
  }
  notifyDeadlineListeners(lessonId);
}

export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(s / 3600);
  const minutes = Math.floor((s % 3600) / 60);
  const seconds = s % 60;
  const mm = String(minutes).padStart(2, '0');
  const ss = String(seconds).padStart(2, '0');
  return hours > 0 ? `${hours}:${mm}:${ss}` : `${mm}:${ss}`;
}
