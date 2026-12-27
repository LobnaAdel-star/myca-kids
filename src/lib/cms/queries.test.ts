import assert from 'node:assert/strict';
import test from 'node:test';
// @ts-expect-error Node's type-strip runner requires the explicit TypeScript extension.
import { landingPageQuery } from './queries.ts';

test('landing page query only references its supplied parameters', () => {
  const parameters = [...landingPageQuery.matchAll(/\$[A-Za-z_]\w*/g)].map(([parameter]) => parameter).sort();

  assert.deepEqual(parameters, ['$pageKind', '$slug']);
});
