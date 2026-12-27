import assert from 'node:assert/strict';
import { test } from 'node:test';
// @ts-expect-error Node's type-strip runner requires the explicit TypeScript extension.
import { claritySnippet } from './clarity.ts';

test('the snippet loads the Clarity tag for the project', () => {
  const snippet = claritySnippet('zlb90b7b82');
  assert.match(snippet, /"zlb90b7b82"/);
  assert.equal(snippet.match(/https:\/\/www\.clarity\.ms\/tag\//g)?.length, 1);
});

test('the project id cannot break out of the script', () => {
  assert.match(claritySnippet(`abc");alert(1);//`), /"abcalert1"/);
});
