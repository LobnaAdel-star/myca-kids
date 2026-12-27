import assert from 'node:assert/strict';
import test from 'node:test';
// @ts-expect-error Node's type-strip runner requires the explicit TypeScript extension.
import { sanitizeBasicHtml } from './safe-html.ts';

test('empty input yields an empty string', () => {
  assert.equal(sanitizeBasicHtml(null), '');
  assert.equal(sanitizeBasicHtml(undefined), '');
  assert.equal(sanitizeBasicHtml('   '), '');
});

test('keeps basic formatting', () => {
  assert.equal(sanitizeBasicHtml('<p>مرحبا <strong>بك</strong></p>'), '<p>مرحبا <strong>بك</strong></p>');
});

test('removes scripts, handlers and dangerous tags', () => {
  const out = sanitizeBasicHtml(
    '<p onclick="x()">a</p><script>alert(1)</script><iframe src="https://evil.test"></iframe><style>p{}</style><form><input></form><svg onload="x()"></svg>',
  );
  assert.equal(out, '<p>a</p>');
});

test('blocks javascript and data urls', () => {
  assert.equal(sanitizeBasicHtml('<a href="javascript:alert(1)">x</a>'), '<a>x</a>');
  assert.equal(sanitizeBasicHtml('<a href="JaVaScRiPt:alert(1)">x</a>'), '<a>x</a>');
  assert.equal(sanitizeBasicHtml('<img src="data:text/html;base64,AAAA">'), '');
  assert.equal(sanitizeBasicHtml('<img src="https://x.test/a.png" onerror="x()">'), '<img src="https://x.test/a.png" loading="lazy" decoding="async">');
  assert.equal(sanitizeBasicHtml('<a href="//evil.test">x</a>'), '<a>x</a>');
});

test('hardens external links and drops style and class', () => {
  const out = sanitizeBasicHtml('<a href="https://example.com" style="position:fixed" class="fixed inset-0">go</a>');
  assert.equal(out, '<a href="https://example.com" target="_blank" rel="noopener noreferrer nofollow">go</a>');
});

test('keeps relative links without target', () => {
  assert.equal(sanitizeBasicHtml('<a href="/courses" target="_blank">c</a>'), '<a href="/courses">c</a>');
});
