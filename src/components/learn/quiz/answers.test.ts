import assert from 'node:assert/strict';
import test from 'node:test';
import { answersFromSaved, payloadFor } from './answers.ts';
import type { QuizQuestion } from '@/lib/api';

const questions: QuizQuestion[] = [
  { id: '1', type: 'single_choice', prompt: '', position: 1, options: ['A', 'B'], numberOfOptions: 2 },
  { id: '2', type: 'multiple_choice', prompt: '', position: 2, options: ['A', 'B'], numberOfOptions: 2 },
  { id: '3', type: 'fill_in_the_blank', prompt: '', position: 3, options: [], numberOfOptions: 2 },
  { id: '4', type: 'plain_text', prompt: '', position: 4, options: [], numberOfOptions: 0 },
];

test('a saved single answer seeds the form as the string the radio group needs', () => {
  assert.deepEqual(answersFromSaved(questions, [{ questionId: '1', answer: ['A'] }]), { 1: 'A' });
});

test('a saved multiple choice answer seeds the form as the list the checkboxes need', () => {
  assert.deepEqual(answersFromSaved(questions, [{ questionId: '2', answer: ['A', 'B'] }]), {
    2: ['A', 'B'],
  });
});

test('a saved fill in the blank answer keeps its blanks in order', () => {
  assert.deepEqual(answersFromSaved(questions, [{ questionId: '3', answer: ['fibre', 'optic'] }]), {
    3: ['fibre', 'optic'],
  });
});

test('a question that was never answered seeds the form empty', () => {
  const restored = answersFromSaved(questions, [{ questionId: '1', answer: [] }]);

  assert.equal(restored['1'], '');
});

test('an answer the quiz no longer has is dropped instead of seeded', () => {
  assert.deepEqual(answersFromSaved(questions, [{ questionId: '99', answer: ['A'] }]), {});
});

test('what was restored is sent back unchanged when the attempt is saved again', () => {
  const stored = [
    { questionId: '1', answer: ['A'] },
    { questionId: '2', answer: ['A', 'B'] },
    { questionId: '3', answer: ['fibre', 'optic'] },
    { questionId: '4', answer: ['prose'] },
  ];

  assert.deepEqual(payloadFor(questions, answersFromSaved(questions, stored)), [
    { questionId: '1', answer: 'A' },
    { questionId: '2', answer: ['A', 'B'] },
    { questionId: '3', answer: ['fibre', 'optic'] },
    { questionId: '4', answer: 'prose' },
  ]);
});

test('an untouched question is sent as an empty answer of its own shape', () => {
  assert.deepEqual(payloadFor(questions, {}), [
    { questionId: '1', answer: '' },
    { questionId: '2', answer: [] },
    { questionId: '3', answer: [] },
    { questionId: '4', answer: '' },
  ]);
});
