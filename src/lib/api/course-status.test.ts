import assert from 'node:assert/strict';
import test from 'node:test';
import { mapCourseStatus } from './course-status.ts';

test('the API status names reach the studio unchanged, except active', () => {
  assert.equal(mapCourseStatus('active'), 'published');
  assert.equal(mapCourseStatus('draft'), 'draft');
  assert.equal(mapCourseStatus('pending'), 'pending');
  assert.equal(mapCourseStatus('inactive'), 'inactive');
  assert.equal(mapCourseStatus('upcoming'), 'upcoming');
  assert.equal(mapCourseStatus('private'), 'private');
  assert.equal(mapCourseStatus('rejected'), 'rejected');
});

// A closed course used to fall through to the default and be shown as a draft.
test('a course with enrolment closed keeps its status', () => {
  assert.equal(mapCourseStatus('enrollment_closed'), 'enrollment_closed');
});

test('anything else lands on draft rather than nowhere', () => {
  assert.equal(mapCourseStatus('something-new'), 'draft');
  assert.equal(mapCourseStatus(null), 'draft');
  assert.equal(mapCourseStatus(7), 'draft');
});
