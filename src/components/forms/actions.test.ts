import assert from 'node:assert/strict';
import test from 'node:test';
// @ts-expect-error Node's type-strip runner requires the explicit TypeScript extension.
import { isSafeActionUrl, safeClientActions } from './actions.ts';

test('isSafeActionUrl rejects non-string and empty values', () => {
  assert.equal(isSafeActionUrl(undefined), false);
  assert.equal(isSafeActionUrl(null), false);
  assert.equal(isSafeActionUrl(42), false);
  assert.equal(isSafeActionUrl(''), false);
  assert.equal(isSafeActionUrl('   '), false);
});

test('isSafeActionUrl allows http, https and same-origin relative paths', () => {
  assert.equal(isSafeActionUrl('https://example.com/thank-you'), true);
  assert.equal(isSafeActionUrl('http://example.com/resource'), true);
  assert.equal(isSafeActionUrl('/thank-you'), true);
  assert.equal(isSafeActionUrl('/forms/download/laravel-guide.pdf'), true);
});

test('isSafeActionUrl rejects javascript: and other schemes', () => {
  assert.equal(isSafeActionUrl('javascript:alert(1)'), false);
  assert.equal(isSafeActionUrl('JAVASCRIPT:alert(1)'), false);
  assert.equal(isSafeActionUrl('data:text/html,<script>alert(1)</script>'), false);
  assert.equal(isSafeActionUrl('vbscript:msgbox(1)'), false);
  assert.equal(isSafeActionUrl('file:///etc/passwd'), false);
  assert.equal(isSafeActionUrl('ftp://example.com'), false);
});

test('isSafeActionUrl rejects protocol-relative and obfuscated URLs', () => {
  assert.equal(isSafeActionUrl('//evil.example.com'), false);
  assert.equal(isSafeActionUrl('/\\evil.example.com'), false);
  assert.equal(isSafeActionUrl('https://example.com\\@evil.com'), false);
  assert.equal(isSafeActionUrl(' java\nscript:alert(1)'), false);
});

test('safeClientActions drops unknown action types', () => {
  assert.deepEqual(
    safeClientActions([{ type: 'eval', url: '/x' }, { type: 'run_script', code: 'x' }]),
    [],
  );
  assert.deepEqual(safeClientActions(null), []);
  assert.deepEqual(safeClientActions(undefined), []);
  assert.deepEqual(safeClientActions('not-an-array'), []);
});

test('safeClientActions drops actions with unsafe URLs', () => {
  assert.deepEqual(
    safeClientActions([
      { type: 'redirect', url: 'javascript:alert(1)' },
      { type: 'download', url: 'data:text/html,x' },
      { type: 'open_url', url: '//evil.example.com' },
    ]),
    [],
  );
});

test('safeClientActions orders actions deterministically: message → download → open_url → redirect', () => {
  const actions = safeClientActions([
    { type: 'redirect', url: '/thank-you', delay_ms: 500 },
    { type: 'show_message', title: 'شكراً', message: 'تم الإرسال' },
    { type: 'download', url: 'https://cdn.example.com/a.pdf', filename: 'a.pdf' },
    { type: 'open_url', url: 'https://example.com', target: '_blank' },
  ]);
  assert.deepEqual(
    actions.map((a) => a.type),
    ['show_message', 'download', 'open_url', 'redirect'],
  );
  assert.equal(actions[1].filename, 'a.pdf');
  assert.equal(actions[2].target, '_blank');
  assert.equal(actions[3].delayMs, 500);
});

test('safeClientActions preserves relative order within a type and caps delay', () => {
  const actions = safeClientActions([
    { type: 'redirect', url: '/a', delay_ms: 999999999 },
    { type: 'download', url: 'https://cdn.example.com/1.pdf' },
    { type: 'download', url: 'https://cdn.example.com/2.pdf' },
  ]);
  assert.deepEqual(
    actions.map((a) => a.type),
    ['download', 'download', 'redirect'],
  );
  assert.equal(actions[2].delayMs, 60_000);
});

test('safeClientActions keeps show_html and drops empty html', () => {
  const actions = safeClientActions([
    { type: 'show_html', html: '<p>شكرا</p>' },
    { type: 'show_html', html: '' },
    { type: 'show_html' },
  ]);
  assert.equal(actions.length, 1);
  assert.equal(actions[0].html, '<p>شكرا</p>');
});
