import type { ID } from '@/lib/api';

export interface QueuedReport {
  lessonId: ID;
  positionSec: number;
}

type Timer = ReturnType<typeof setTimeout>;

/**
 * Progress reports are throttled, so one can still be waiting when the student moves on. A waiting
 * report belongs to the lesson it was made on: sent later against whatever lesson the player shows
 * by then, it records the old position on the new lesson. Every report carries its lesson, and a
 * report for a different lesson flushes the waiting one first.
 */
export class ProgressQueue {
  private lastRun = 0;
  private pending: QueuedReport | null = null;
  private timer: Timer | null = null;

  private readonly send: (report: QueuedReport) => void;
  private readonly delayMs: number;
  private readonly now: () => number;
  private readonly schedule: (run: () => void, ms: number) => Timer;
  private readonly clear: (timer: Timer) => void;

  constructor(
    send: (report: QueuedReport) => void,
    delayMs: number,
    now: () => number = () => Date.now(),
    schedule: (run: () => void, ms: number) => Timer = (run, ms) => setTimeout(run, ms),
    clear: (timer: Timer) => void = (timer) => clearTimeout(timer),
  ) {
    this.send = send;
    this.delayMs = delayMs;
    this.now = now;
    this.schedule = schedule;
    this.clear = clear;
  }

  report(lessonId: ID, positionSec: number): void {
    if (!(positionSec > 0)) return;

    // The waiting report is about a lesson the student has left: send it against that lesson now,
    // before this one takes its place in the queue.
    if (this.pending && String(this.pending.lessonId) !== String(lessonId)) this.flush();

    this.pending = { lessonId, positionSec };

    const elapsed = this.now() - this.lastRun;
    if (elapsed >= this.delayMs) {
      this.flush();
      return;
    }
    if (this.timer === null) this.timer = this.schedule(() => this.flush(), this.delayMs - elapsed);
  }

  /** Send whatever is waiting now — the student left the page, or the lesson ended. */
  flush(): void {
    this.cancelTimer();
    const pending = this.pending;
    this.pending = null;
    if (!pending) return;
    this.lastRun = this.now();
    this.send(pending);
  }

  private cancelTimer(): void {
    if (this.timer !== null) {
      this.clear(this.timer);
      this.timer = null;
    }
  }
}
