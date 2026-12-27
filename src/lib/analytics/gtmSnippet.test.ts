import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
// @ts-expect-error Node's type-strip runner requires the explicit TypeScript extension.
import { gtmSnippet } from './gtmSnippet.ts';
// @ts-expect-error Node's type-strip runner requires the explicit TypeScript extension.
import { claritySnippet } from './clarity.ts';
// @ts-expect-error Node's type-strip runner requires the explicit TypeScript extension.
import { TRACKER_GAP_MS, deferredTrackerLoader } from './trackerLoader.ts';
// @ts-expect-error Node's type-strip runner requires the explicit TypeScript extension.
import { metaPixelSnippet } from '../metaPixel/pixel.ts';

test('the snippet loads the container immediately, without waiting for an interaction', () => {
  const snippet = gtmSnippet('GTM-T85ZFPQZ');
  assert.match(snippet, /"GTM-T85ZFPQZ"/);
  assert.doesNotMatch(snippet, /addEventListener|pointerdown|keydown|scroll/);
  assert.equal(snippet.match(/gtm\.js\?id=/g)?.length, 1);
});

test('the container id cannot break out of the script', () => {
  assert.match(gtmSnippet(`GTM-X');alert(1);//`), /"GTM-Xalert1"/);
});

test('only Tag Manager is referenced', () => {
  const snippet = gtmSnippet('GTM-T85ZFPQZ');
  assert.doesNotMatch(snippet, /gtag|fbq|connect\.facebook|googleadservices|google-analytics/);
});

function trackerHarness() {
  const requests: string[] = [];
  const target = new EventTarget();
  const timers: { fn: () => void; ms: number }[] = [];
  const idles: (() => void)[] = [];
  const document = {
    readyState: 'loading',
    createElement: () => ({}),
    getElementsByTagName: () => [{ parentNode: { insertBefore: (node: { src: string }) => requests.push(node.src) } }],
  };
  let added = 0;
  let removed = 0;
  const browser = {
    document,
    addEventListener: (...args: Parameters<EventTarget['addEventListener']>) => {
      added += 1;
      target.addEventListener(...args);
    },
    removeEventListener: (...args: Parameters<EventTarget['removeEventListener']>) => {
      removed += 1;
      target.removeEventListener(...args);
    },
    get listenerCounts() {
      return { added, removed };
    },
    requestIdleCallback: (callback: () => void) => idles.push(callback),
    setTimeout: (fn: () => void, ms: number) => timers.push({ fn, ms }),
    dataLayer: [] as { event: string }[],
    fbq: undefined as unknown as { queue: [string, string][] },
    clarity: undefined as unknown as { (...args: string[]): void; q: [string, string][] },
  };
  const context = {
    window: browser,
    document,
    get fbq() {
      return browser.fbq;
    },
    get clarity() {
      return browser.clarity;
    },
  };
  return {
    requests,
    target,
    timers,
    idles,
    browser,
    context,
    flushIdle: () => {
      while (idles.length) (idles.shift() as () => void)();
    },
    flushTimers: () => {
      while (timers.length) (timers.shift() as { fn: () => void }).fn();
    },
  };
}

test('the landing trackers load one at a time, a gap apart, starting on the first interaction', () => {
  const h = trackerHarness();
  runInNewContext(gtmSnippet('GTM-T85ZFPQZ', deferredTrackerLoader), h.context);
  runInNewContext(claritySnippet('zlb90b7b82', deferredTrackerLoader), h.context);
  runInNewContext(metaPixelSnippet('853883041024764', deferredTrackerLoader), h.context);
  h.browser.clarity('set', 'landing');

  // Nothing loads before the visitor interacts, and the early events are still queued.
  assert.equal(h.requests.length, 0);
  assert.equal(h.browser.dataLayer[0].event, 'gtm.js');
  assert.equal(h.browser.fbq.queue[1][1], 'PageView');
  assert.equal(h.browser.clarity.q[0][1], 'landing');

  // The tap itself only schedules the first tracker: nothing runs inside the tap handler.
  h.target.dispatchEvent(new Event('pointerdown'));
  assert.equal(h.requests.length, 0);

  h.flushIdle();
  assert.deepEqual(h.requests, ['https://www.googletagmanager.com/gtm.js?id=GTM-T85ZFPQZ']);

  // The second waits for the gap, then loads in idle; the third waits for the gap again.
  assert.equal(h.timers.length, 1);
  assert.equal(h.timers[0].ms, TRACKER_GAP_MS);
  h.flushTimers();
  h.flushIdle();
  assert.deepEqual(h.requests.slice(1), ['https://www.clarity.ms/tag/zlb90b7b82']);

  h.flushTimers();
  h.flushIdle();
  assert.deepEqual(h.requests.slice(2), ['https://connect.facebook.net/en_US/fbevents.js']);
  assert.equal(h.timers.length, 0);

  // Each snippet inserts its script exactly once, however many interactions follow.
  h.target.dispatchEvent(new Event('pointerdown'));
  h.target.dispatchEvent(new Event('keydown'));
  h.flushIdle();
  h.flushTimers();
  h.flushIdle();
  assert.equal(h.requests.length, 3);
});

test('every snippet removes the listeners it added, on the first interaction', () => {
  const h = trackerHarness();
  runInNewContext(gtmSnippet('GTM-T85ZFPQZ', deferredTrackerLoader), h.context);
  runInNewContext(claritySnippet('zlb90b7b82', deferredTrackerLoader), h.context);
  runInNewContext(metaPixelSnippet('853883041024764', deferredTrackerLoader), h.context);
  assert.deepEqual(h.browser.listenerCounts, { added: 12, removed: 0 });

  h.target.dispatchEvent(new Event('pointerdown'));
  assert.deepEqual(h.browser.listenerCounts, { added: 12, removed: 12 });
  h.flushIdle();

  // A second tap cannot start a second drain: the shared state is already done.
  h.target.dispatchEvent(new Event('pointerdown'));
  h.flushIdle();
  assert.equal(h.requests.length, 1);
});

test('a tracker that arrives while a gap is pending still waits for the gap', () => {
  const h = trackerHarness();
  runInNewContext(`(${deferredTrackerLoader})(first)`, {
    window: h.browser,
    document: h.browser.document,
    first: () => h.requests.push('first'),
  });
  runInNewContext(`(${deferredTrackerLoader})(second)`, {
    window: h.browser,
    document: h.browser.document,
    second: () => h.requests.push('second'),
  });
  h.target.dispatchEvent(new Event('pointerdown'));
  h.flushIdle();
  assert.deepEqual(h.requests, ['first']);
  assert.equal(h.timers.length, 1);
  assert.equal(h.timers[0].ms, TRACKER_GAP_MS);

  // Mid-gap: a third snippet arrives. It must not collapse the pending gap.
  runInNewContext(`(${deferredTrackerLoader})(third)`, {
    window: h.browser,
    document: h.browser.document,
    third: () => h.requests.push('third'),
  });
  h.flushIdle();
  assert.deepEqual(h.requests, ['first']);

  h.flushTimers();
  h.flushIdle();
  assert.deepEqual(h.requests, ['first', 'second']);

  h.flushTimers();
  h.flushIdle();
  assert.deepEqual(h.requests, ['first', 'second', 'third']);
});

test('a landing tracker that arrives after the first interaction still loads', () => {
  const h = trackerHarness();
  runInNewContext(`(${deferredTrackerLoader})(first)`, {
    window: h.browser,
    document: h.browser.document,
    first: () => h.requests.push('first'),
  });
  h.target.dispatchEvent(new Event('pointerdown'));
  h.flushIdle();
  assert.deepEqual(h.requests, ['first']);

  runInNewContext(`(${deferredTrackerLoader})(late)`, {
    window: h.browser,
    document: h.browser.document,
    late: () => h.requests.push('late'),
  });
  h.flushIdle();
  assert.deepEqual(h.requests, ['first', 'late']);
});

test('a landing tracker waits for a real interaction', () => {
  const target = new EventTarget();
  const document = { readyState: 'complete' };
  const browser = {
    addEventListener: target.addEventListener.bind(target),
    removeEventListener: target.removeEventListener.bind(target),
    setTimeout: (fn: () => void) => fn(),
  };
  let calls = 0;
  runInNewContext(`(${deferredTrackerLoader})(load)`, { window: browser, document, load: () => ++calls });
  assert.equal(calls, 0);
  target.dispatchEvent(new Event('touchstart'));
  assert.equal(calls, 1);
});

test('a landing tracker ignores a scroll the page makes itself and starts on a wheel', () => {
  const target = new EventTarget();
  const document = { readyState: 'complete' };
  const browser = {
    addEventListener: target.addEventListener.bind(target),
    removeEventListener: target.removeEventListener.bind(target),
    setTimeout: (fn: () => void) => fn(),
  };
  let calls = 0;
  runInNewContext(`(${deferredTrackerLoader})(load)`, { window: browser, document, load: () => ++calls });
  const page = new Event('scroll');
  Object.defineProperty(page, 'target', { value: document });
  target.dispatchEvent(page);
  assert.equal(calls, 0);
  target.dispatchEvent(new Event('wheel'));
  assert.equal(calls, 1);
});
