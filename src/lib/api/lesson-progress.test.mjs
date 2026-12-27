import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';

const hooks = registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('.') && !/\.(ts|mjs|js|json)$/.test(specifier)) {
      return nextResolve(`${new URL(specifier, context.parentURL).href}.ts`, context);
    }
    return nextResolve(specifier, context);
  },
});
const { resumeStartAt, resumeStartAtFor } = await import('./lesson-progress.ts');
hooks.deregister();

function progressBody(currentDuration, lessonDuration) {
  return {
    data: {
      lesson_id: '7',
      current_duration: currentDuration,
      lesson_duration_seconds: lessonDuration,
      watched_seconds: currentDuration,
      is_completed: false,
      course_progress: null,
    },
  };
}

test('a saved playhead resumes the lesson where it stopped', () => {
  assert.equal(resumeStartAt({ positionSec: 90, durationSec: 600 }), 90);
  assert.equal(resumeStartAt({ positionSec: 90.7, durationSec: 600 }), 90);
});

test('a lesson with no saved playhead starts from the beginning', () => {
  assert.equal(resumeStartAt(null), 0);
  assert.equal(resumeStartAt({ positionSec: 0, durationSec: 600 }), 0);
});

test('an unreadable playhead starts from the beginning', () => {
  assert.equal(resumeStartAt({ positionSec: Number.NaN, durationSec: 600 }), 0);
  assert.equal(resumeStartAt({ positionSec: -12, durationSec: 600 }), 0);
  assert.equal(resumeStartAt({ positionSec: 90, durationSec: 0 }), 90);
});

test('a playhead at the end of the video restarts instead of resuming', () => {
  assert.equal(resumeStartAt({ positionSec: 600, durationSec: 600 }), 0);
  assert.equal(resumeStartAt({ positionSec: 597, durationSec: 600 }), 0);
  assert.equal(resumeStartAt({ positionSec: 590, durationSec: 600 }), 590);
});

test('the saved position comes from the lesson progress endpoint', async () => {
  const http = async () => progressBody(90, 600);
  assert.equal(await resumeStartAtFor(http, '7'), 90);
});

test('a lesson still starts when the saved position cannot be read', async () => {
  const http = async () => {
    throw new Error('progress unavailable');
  };
  assert.equal(await resumeStartAtFor(http, '7'), 0);
});
