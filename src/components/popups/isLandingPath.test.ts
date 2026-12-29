import assert from 'node:assert/strict';
import test from 'node:test';
import { isLandingPath } from './isLandingPath.ts';

test('suppresses popups on paths for individual bootcamp and course landings', () => {
  for (const path of ['/consultation', '/consultation/', '/bootcamps/cyber-security-bootcamp', '/bootcamps/ai-bootcamp/', '/courses/ccna-course/landing', '/landing-pay/ai-bootcamp', '/courses/%D8%AF%D9%88%D8%B1%D8%A9/landing/']) {
    assert.equal(isLandingPath(path), true, path);
  }
});

test('suppresses popups on kids landing paths', () => {
  for (const path of ['/kids/landing/telecom', '/kids/landing/telecom/', '/kids/landing/telecom/about']) {
    assert.equal(isLandingPath(path), true, path);
  }
});

test('preserves popups on catalogues, normal courses and unrelated paths', () => {
  for (const path of [null, '/consultations', '/consultation/extra', '/bootcamps', '/bootcamps/', '/bootcamps/example/register', '/courses', '/courses/example', '/courses/example/landing/extra', '/en/courses/example/landing', '/kids', '/kids/landing', '/kids/courses']) {
    assert.equal(isLandingPath(path), false, String(path));
  }
});
