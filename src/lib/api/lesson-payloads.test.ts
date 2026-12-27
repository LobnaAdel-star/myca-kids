import assert from 'node:assert/strict';
import { test } from 'node:test';

import { lessonPayload, rememberLessonPayloads } from './lesson-payloads.ts';

function curriculum(summary: string) {
  return [
    {
      id: 1,
      title: 'Section',
      lessons: [{ id: 99, summary }],
      items: [{ id: 99, type: 'lesson', title: 'Lesson' }],
    },
  ];
}

// A module-level Map keyed by course id served both of these readers from one entry: whichever
// request finished last decided what the other one saw.
test('two courses holding the same lesson id keep their own payload', () => {
  const first = { id: 7, slug: 'shared-course' };
  const second = { id: 7, slug: 'shared-course' };

  rememberLessonPayloads(first, curriculum('visitor one'));
  rememberLessonPayloads(second, curriculum('visitor two'));

  assert.equal(lessonPayload(first, 99).summary, 'visitor one');
  assert.equal(lessonPayload(second, 99).summary, 'visitor two');
});

test('a payload is not kept alive for a later course', () => {
  let course: object | null = { id: 7, slug: 'shared-course' };
  rememberLessonPayloads(course, curriculum('first read'));
  assert.equal(lessonPayload(course, 99).summary, 'first read');
  course = null;

  const next = { id: 7, slug: 'shared-course' };
  assert.deepEqual(lessonPayload(next, 99), {});
});
