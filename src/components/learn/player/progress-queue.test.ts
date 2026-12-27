import assert from 'node:assert/strict';
import { test } from 'node:test';

import { ProgressQueue, type QueuedReport } from './progress-queue.ts';

function harness(delayMs = 20_000) {
  // Far enough from the queue's zero that the first report is not throttled, as in the browser.
  let now = 1_000_000;
  const sent: QueuedReport[] = [];
  let run: (() => void) | null = null;
  const queue = new ProgressQueue(
    (report) => sent.push(report),
    delayMs,
    () => now,
    (fn) => {
      run = fn;
      return 1 as unknown as ReturnType<typeof setTimeout>;
    },
    () => {
      run = null;
    },
  );
  return {
    queue,
    sent,
    advance: (ms: number) => {
      now += ms;
    },
    fire: () => {
      const pending = run;
      run = null;
      pending?.();
    },
    armed: () => run !== null,
  };
}

test('the first report goes at once and the next waits for the throttle', () => {
  const h = harness();
  h.queue.report('11', 30);
  assert.deepEqual(h.sent, [{ lessonId: '11', positionSec: 30 }]);

  h.queue.report('11', 45);
  assert.deepEqual(h.sent, [{ lessonId: '11', positionSec: 30 }]);
  assert.equal(h.armed(), true);

  h.advance(20_000);
  h.fire();
  assert.deepEqual(h.sent, [
    { lessonId: '11', positionSec: 30 },
    { lessonId: '11', positionSec: 45 },
  ]);
});

test('a waiting report is sent against its own lesson when the student moves on', () => {
  const h = harness();
  h.queue.report('11', 30);
  h.queue.report('11', 45);
  assert.equal(h.armed(), true);

  // The student opens lesson 12 within the throttle window.
  h.queue.report('12', 3);

  assert.deepEqual(h.sent, [
    { lessonId: '11', positionSec: 30 },
    { lessonId: '11', positionSec: 45 },
  ]);

  h.advance(20_000);
  h.fire();
  assert.deepEqual(h.sent, [
    { lessonId: '11', positionSec: 30 },
    { lessonId: '11', positionSec: 45 },
    { lessonId: '12', positionSec: 3 },
  ]);
});

test('a zero position is never reported, and never displaces a waiting report', () => {
  const h = harness();
  h.queue.report('11', 30);
  h.queue.report('11', 0);
  h.queue.report('12', 0);
  assert.deepEqual(h.sent, [{ lessonId: '11', positionSec: 30 }]);
});

test('flush sends what is waiting and leaves nothing armed', () => {
  const h = harness();
  h.queue.report('11', 30);
  h.queue.report('11', 45);
  h.queue.flush();
  assert.deepEqual(h.sent, [
    { lessonId: '11', positionSec: 30 },
    { lessonId: '11', positionSec: 45 },
  ]);
  assert.equal(h.armed(), false);
});
