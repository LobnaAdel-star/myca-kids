import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
// @ts-expect-error Node's type-strip runner requires the explicit TypeScript extension.
import { metaPixelId, metaPixelNoscriptUrl, metaPixelReady, metaPixelSnippet, sendMetaCustomEvent, sendMetaEvent } from './pixel.ts';

type Globals = { window?: { fbq?: unknown; dataLayer?: unknown[] } };
const globals = globalThis as unknown as Globals;
const PIXEL = '853883041024764';

function recordingFbq() {
  const calls: unknown[][] = [];
  const fbq = (...args: unknown[]) => void calls.push(args);
  return { fbq, calls };
}

beforeEach(() => {
  globals.window = {};
});

afterEach(() => {
  delete globals.window;
  delete process.env.NEXT_PUBLIC_META_PIXEL_ID;
});

test('only a numeric pixel id enables the pixel', () => {
  for (const value of [undefined, '', '   ', 'GTM-T85ZFPQZ', '123', '8538830410247<script>']) {
    if (value === undefined) delete process.env.NEXT_PUBLIC_META_PIXEL_ID;
    else process.env.NEXT_PUBLIC_META_PIXEL_ID = value;
    assert.equal(metaPixelId(), null, String(value));
  }
  process.env.NEXT_PUBLIC_META_PIXEL_ID = ` ${PIXEL} `;
  assert.equal(metaPixelId(), PIXEL);
});

test('the base code loads fbevents once, turns off automatic history page views, then inits and counts the first page', () => {
  const snippet = metaPixelSnippet(PIXEL);
  assert.match(snippet, /if\(f\.fbq\)return;/);
  assert.equal(snippet.match(/connect\.facebook\.net\/en_US\/fbevents\.js/g)?.length, 1);
  const disable = snippet.indexOf('fbq.disablePushState=true');
  const init = snippet.indexOf(`fbq('init',"${PIXEL}")`);
  const pageView = snippet.indexOf("fbq('track','PageView')");
  assert.ok(disable > 0 && disable < init && init < pageView);
  assert.equal(snippet.match(/'track'/g)?.length, 1);
  assert.doesNotMatch(snippet, /dataLayer|gtag|googletagmanager/);
});

test('the noscript fallback counts a page view for the configured pixel', () => {
  assert.equal(metaPixelNoscriptUrl(PIXEL), `https://www.facebook.com/tr?id=${PIXEL}&ev=PageView&noscript=1`);
});

test('nothing is sent without a configured id, even when fbq exists', () => {
  const { fbq, calls } = recordingFbq();
  globals.window = { fbq };
  assert.equal(metaPixelReady(), false);
  assert.equal(sendMetaEvent('PageView'), false);
  assert.equal(calls.length, 0);
});

test('nothing is sent when the base code is not on the page', () => {
  process.env.NEXT_PUBLIC_META_PIXEL_ID = PIXEL;
  assert.equal(metaPixelReady(), false);
  assert.equal(sendMetaEvent('PageView'), false);
});

test('events reach fbq, with the event id as the dedup key, and never the dataLayer', () => {
  process.env.NEXT_PUBLIC_META_PIXEL_ID = PIXEL;
  const { fbq, calls } = recordingFbq();
  globals.window = { fbq };
  assert.equal(sendMetaEvent('PageView'), true);
  assert.equal(sendMetaEvent('Purchase', { value: 10, currency: 'USD' }, '501'), true);
  assert.deepEqual(calls, [
    ['track', 'PageView', undefined],
    ['track', 'Purchase', { value: 10, currency: 'USD' }, { eventID: '501' }],
  ]);
  assert.equal(globals.window?.dataLayer, undefined);
});

test('a throwing fbq does not break the page', () => {
  process.env.NEXT_PUBLIC_META_PIXEL_ID = PIXEL;
  globals.window = {
    fbq: () => {
      throw new Error('blocked');
    },
  };
  assert.equal(sendMetaEvent('PageView'), false);
});

test('custom events reach fbq as trackCustom, and only when the pixel is configured and loaded', () => {
  const { fbq, calls } = recordingFbq();
  globals.window = { fbq };
  assert.equal(sendMetaCustomEvent('Step1Complete'), false);
  process.env.NEXT_PUBLIC_META_PIXEL_ID = PIXEL;
  assert.equal(sendMetaCustomEvent('Step1Complete'), true);
  assert.deepEqual(calls, [['trackCustom', 'Step1Complete', undefined]]);
  globals.window = { fbq: () => { throw new Error('blocked'); } };
  assert.equal(sendMetaCustomEvent('Step1Complete'), false);
});
