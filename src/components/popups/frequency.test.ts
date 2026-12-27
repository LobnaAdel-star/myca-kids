import assert from 'node:assert/strict';
import test from 'node:test';
// @ts-expect-error Node's type-strip runner requires the explicit TypeScript extension.
import { canShow, emptyState, firstEligible, parseState, recordAction, recordView, storageKey } from './frequency.ts';
// @ts-expect-error Node's type-strip runner requires the explicit TypeScript extension.
import { detectDevice, normalizePath, scrollProgress, triggerDelayMs } from './targeting.ts';

const freq = (over: Record<string, unknown> = {}) =>
  ({ maxViews: 2, period: 'day', minIntervalMinutes: 0, stopAfter: [], ...over }) as never;

const HOUR = 3_600_000;

test('a popup limited to two views per day stops after two and returns next day', () => {
  const f = freq();
  let s = emptyState();
  assert.equal(canShow(f, s, 0), true);
  s = recordView(f, s, 0);
  assert.equal(canShow(f, s, HOUR), true);
  s = recordView(f, s, HOUR);
  assert.equal(canShow(f, s, 2 * HOUR), false);
  assert.equal(canShow(f, s, 25 * HOUR), true);
  s = recordView(f, s, 25 * HOUR);
  assert.equal(s.views, 1);
});

test('ever period never resets', () => {
  const f = freq({ period: 'ever', maxViews: 1 });
  const s = recordView(f, emptyState(), 1000);
  assert.equal(canShow(f, s, 1000 * 3600 * 24 * 400), false);
});

test('non-positive max views means unlimited', () => {
  const f = freq({ maxViews: 0 });
  let s = emptyState();
  for (let i = 0; i < 20; i += 1) s = recordView(f, s, i);
  assert.equal(canShow(f, s, 21), true);
});

test('minimum interval blocks until it elapses', () => {
  const f = freq({ maxViews: 0, minIntervalMinutes: 30 });
  const s = recordView(f, emptyState(), 1000);
  assert.equal(canShow(f, s, 1000 + 29 * 60_000), false);
  assert.equal(canShow(f, s, 1000 + 30 * 60_000), true);
});

test('stop_after only stops for listed actions', () => {
  const f = freq({ stopAfter: ['dismiss', 'submit'] });
  const s = recordView(f, emptyState(), 0);
  assert.equal(recordAction(f, s, 'cta_click').stopped, false);
  assert.equal(recordAction(f, s, 'impression').stopped, false);
  const stopped = recordAction(f, s, 'dismiss');
  assert.equal(stopped.stopped, true);
  assert.equal(canShow(f, stopped, 100 * HOUR), false);
});

test('corrupted stored state falls back to empty', () => {
  assert.deepEqual(parseState('not json'), emptyState());
  assert.deepEqual(parseState(null), emptyState());
  assert.deepEqual(parseState('{"views":-3,"stopped":"yes"}'), emptyState());
});

test('storage key includes id and version', () => {
  assert.equal(storageKey({ id: 4, version: 99 }), 'popup:4:99');
});

test('firstEligible keeps priority order and skips exhausted popups', () => {
  const a = { id: 1, version: 1, frequency: freq({ maxViews: 1, period: 'ever' }) } as never;
  const b = { id: 2, version: 1, frequency: freq() } as never;
  const states: Record<number, ReturnType<typeof emptyState>> = {
    1: { views: 1, windowStart: 1, lastShown: 1, stopped: false },
    2: emptyState(),
  };
  const load = (p: { id: number }) => states[p.id];
  assert.equal((firstEligible([a, b], 10, load) as unknown as { id: number }).id, 2);
  assert.equal(firstEligible([a], 10, load), null);
});

test('device detection and path normalisation', () => {
  assert.equal(detectDevice(400), 'mobile');
  assert.equal(detectDevice(1024), 'desktop');
  assert.equal(normalizePath('/courses/foo/?a=1#x'), '/courses/foo');
  assert.equal(normalizePath('/'), '/');
  assert.equal(normalizePath(null), '/');
});

test('scroll progress and delay helpers', () => {
  assert.equal(scrollProgress(0, 500, 800), 100);
  assert.equal(scrollProgress(500, 2000, 1000), 50);
  assert.equal(scrollProgress(5000, 2000, 1000), 100);
  assert.equal(triggerDelayMs('on_load', 9), 0);
  assert.equal(triggerDelayMs('delay', 3), 3000);
  assert.equal(triggerDelayMs('delay', -1), 0);
});
