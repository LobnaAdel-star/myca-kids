import assert from 'node:assert/strict';
import { test } from 'node:test';
// @ts-expect-error Node's type-strip runner requires the explicit TypeScript extension.
import { pageNameFromTitle, whatsappSourceText, withWhatsappText } from './whatsappSource.ts';

test('takes the page name before the site name or a subtitle', () => {
  assert.equal(pageNameFromTitle('دورة هندسة الاتصالات المتكاملة - My-Communication'), 'دورة هندسة الاتصالات المتكاملة');
  assert.equal(pageNameFromTitle('معسكر الأمن السيبراني — من الشبكات إلى العمليات'), 'معسكر الأمن السيبراني');
  assert.equal(pageNameFromTitle('دورة CCNA | أكاديمية'), 'دورة CCNA');
  assert.equal(pageNameFromTitle('دورة CompTIA Security+'), 'دورة CompTIA Security+');
});

test('names the page and its address', () => {
  assert.equal(
    whatsappSourceText('دورة NOC - My-Communication', '/courses/noc/landing'),
    'مرحباً، أتواصل معكم من صفحة: دورة NOC\nhttps://my-communication.com/courses/noc/landing',
  );
});

test('adds the message to a wa.me link and leaves other links alone', () => {
  assert.equal(withWhatsappText('https://wa.me/962797435966', 'مرحبا'), 'https://wa.me/962797435966?text=%D9%85%D8%B1%D8%AD%D8%A8%D8%A7');
  assert.equal(withWhatsappText('https://wa.me/962795767391?text=x', 'مرحبا'), 'https://wa.me/962795767391?text=x');
  assert.equal(withWhatsappText('https://example.com/', 'مرحبا'), 'https://example.com/');
  assert.equal(withWhatsappText('not a url', 'مرحبا'), 'not a url');
});
