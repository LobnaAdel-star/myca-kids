import assert from 'node:assert/strict';
import test from 'node:test';
import {
  assignmentPhase,
  fileExtension,
  formatAssignmentDate,
  submitErrorMessage,
  validateAssignmentDraft,
  validateAssignmentFiles,
  type AssignmentFileRules,
// @ts-expect-error Node's type-strip runner requires the explicit TypeScript extension.
} from './assignments.ts';
import type { AssignmentSubmission } from './types';

const rules: AssignmentFileRules = { allowedExtensions: ['pdf', 'docx'], maxFiles: 2, maxFileKb: 10 };

function submission(overrides: Partial<AssignmentSubmission>): AssignmentSubmission {
  return {
    id: '1',
    lessonId: '1',
    courseId: '1',
    attemptNo: 1,
    status: 'submitted',
    isLate: false,
    grade: null,
    passed: null,
    submittedAt: null,
    gradedAt: null,
    body: null,
    feedback: null,
    graderName: null,
    files: [],
    ...overrides,
  };
}

test('phase follows the latest attempt', () => {
  assert.equal(assignmentPhase(null), 'not_submitted');
  assert.equal(assignmentPhase(submission({ status: 'under_review' })), 'under_review');
  assert.equal(assignmentPhase(submission({ status: 'graded', passed: true })), 'passed');
  assert.equal(assignmentPhase(submission({ status: 'graded', passed: false })), 'failed');
  assert.equal(assignmentPhase(submission({ status: 'returned' })), 'returned');
});

test('file extension is the lower-cased last segment', () => {
  assert.equal(fileExtension('Report.Final.PDF'), 'pdf');
  assert.equal(fileExtension('.env'), '');
  assert.equal(fileExtension('noext'), '');
  assert.equal(fileExtension('trailing.'), '');
});

test('file checks reject count, extension, empty and size', () => {
  assert.equal(validateAssignmentFiles([{ name: 'a.pdf', size: 100 }], rules), null);
  assert.match(validateAssignmentFiles([{ name: 'a.pdf', size: 1 }, { name: 'b.pdf', size: 1 }, { name: 'c.pdf', size: 1 }], rules) ?? '', /2/);
  assert.match(validateAssignmentFiles([{ name: 'page.html', size: 1 }], rules) ?? '', /page\.html/);
  assert.match(validateAssignmentFiles([{ name: 'a.pdf', size: 0 }], rules) ?? '', /فارغ/);
  assert.match(validateAssignmentFiles([{ name: 'a.pdf', size: 10 * 1024 + 1 }], rules) ?? '', /يتجاوز/);
  assert.equal(validateAssignmentFiles([{ name: 'a.pdf', size: 10 * 1024 }], rules), null);
});

test('draft requirements follow the submission mode', () => {
  const empty = { body: '  ', files: [] };
  const withFile = { body: '', files: [{ name: 'a.pdf', size: 1 }] };
  assert.notEqual(validateAssignmentDraft(empty, { ...rules, submissionMode: 'text' }), null);
  assert.equal(validateAssignmentDraft({ body: 'answer', files: [] }, { ...rules, submissionMode: 'text' }), null);
  assert.notEqual(validateAssignmentDraft(empty, { ...rules, submissionMode: 'file' }), null);
  assert.equal(validateAssignmentDraft(withFile, { ...rules, submissionMode: 'file' }), null);
  assert.notEqual(validateAssignmentDraft(empty, { ...rules, submissionMode: 'both' }), null);
  assert.equal(validateAssignmentDraft(withFile, { ...rules, submissionMode: 'both' }), null);
  assert.notEqual(validateAssignmentDraft({ body: 'x'.repeat(20001), files: [] }, { ...rules, submissionMode: 'text' }), null);
});

test('dates render in the given time zone and survive a bad one', () => {
  const iso = '2026-10-01T22:30:00+00:00';
  assert.match(formatAssignmentDate(iso, 'Asia/Riyadh') ?? '', /2 أكتوبر 2026/);
  assert.match(formatAssignmentDate(iso, 'UTC') ?? '', /1 أكتوبر 2026/);
  assert.ok(formatAssignmentDate(iso, 'Not/AZone'));
  assert.equal(formatAssignmentDate(null), null);
  assert.equal(formatAssignmentDate('garbage'), null);
});

test('submit errors map to Arabic copy', () => {
  assert.equal(submitErrorMessage({ status: 409, code: 'SUBMISSION_CONFLICT', fieldErrors: null }), 'تم استلام تسليمك بالفعل');
  assert.match(submitErrorMessage({ status: 422, code: 'ASSIGNMENT_CLOSED', fieldErrors: null }) ?? '', /انتهت/);
  assert.equal(submitErrorMessage({ status: 422, code: '', fieldErrors: { 'files.0': ['bad file'] } }), 'bad file');
  assert.equal(submitErrorMessage({ status: 500, code: '', fieldErrors: null }), null);
});
