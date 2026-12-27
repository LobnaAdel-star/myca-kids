import assert from 'node:assert/strict';
import test from 'node:test';
// @ts-expect-error Node's type-strip runner requires the explicit TypeScript extension.
import { accessEnded, enrolmentCta, enrolmentStatus } from './enrolment-status.ts';

const NOW = new Date('2026-12-25T12:00:00.000Z');

test('an enrolment whose access ended is reported as expired', () => {
  assert.equal(enrolmentStatus('2026-12-24T12:00:00.000Z', false, NOW), 'expired');
  assert.equal(enrolmentStatus('2026-12-25T12:00:00.000Z', false, NOW), 'expired');
});

test('an enrolment still inside its access period stays active', () => {
  assert.equal(enrolmentStatus('2026-12-26T12:00:00.000Z', false, NOW), 'active');
  assert.equal(enrolmentStatus(null, false, NOW), 'active');
});

test('a finished course is completed until its access ends', () => {
  assert.equal(enrolmentStatus('2026-12-26T12:00:00.000Z', true, NOW), 'completed');
  assert.equal(enrolmentStatus(null, true, NOW), 'completed');
});

test('an unreadable expiry date does not expire an enrolment', () => {
  assert.equal(enrolmentStatus('not-a-date', false, NOW), 'active');
});

test('an ended enrolment offers the course page, not a resume into the player', () => {
  assert.equal(accessEnded('expired'), true);
  assert.equal(accessEnded('revoked'), true);
  assert.equal(accessEnded('active'), false);
  assert.equal(accessEnded('completed'), false);

  assert.equal(enrolmentCta('expired', false, true), 'view');
  assert.equal(enrolmentCta('expired', true, true), 'view');
  assert.equal(enrolmentCta('revoked', false, false), 'view');
});

test('a live enrolment keeps the resume and review actions', () => {
  assert.equal(enrolmentCta('active', false, true), 'continue');
  assert.equal(enrolmentCta('active', false, false), 'start');
  assert.equal(enrolmentCta('completed', true, true), 'review');
});
