import assert from 'node:assert/strict';
import test from 'node:test';
// @ts-expect-error Node's type-strip runner requires the explicit TypeScript extension.
import { resolveDisplayMode, splitSteps, stepIndexOfField } from './steps.ts';

const f = (id: string, type = 'text') =>
  ({ id, type, label: id, required: false, options: [] }) as never;

test('fields before the first step belong to step one', () => {
  const steps = splitSteps([f('a'), f('s1', 'step'), f('b'), f('s2', 'step'), f('c')]);
  assert.equal(steps.length, 3);
  assert.equal(steps[0].heading, null);
  assert.deepEqual(steps[0].fields.map((x: { id: string }) => x.id), ['a']);
  assert.deepEqual(steps[2].fields.map((x: { id: string }) => x.id), ['c']);
});

test('a leading step marker is the first step heading', () => {
  const steps = splitSteps([f('s1', 'step'), f('a'), f('s2', 'step'), f('b')]);
  assert.equal(steps.length, 2);
  assert.equal(steps[0].heading?.id, 's1');
});

test('a form without step fields has one step', () => {
  assert.equal(splitSteps([f('a'), f('b')]).length, 1);
});

test('display mode resolves override then form mode and needs more than one step', () => {
  assert.equal(resolveDisplayMode('multi_step', 'inherit', 3), 'multi_step');
  assert.equal(resolveDisplayMode('multi_step', undefined, 3), 'multi_step');
  assert.equal(resolveDisplayMode('multi_step', 'single', 3), 'single');
  assert.equal(resolveDisplayMode('single', 'multi_step', 3), 'multi_step');
  assert.equal(resolveDisplayMode('multi_step', 'inherit', 1), 'single');
});

test('stepIndexOfField locates the owning step', () => {
  const steps = splitSteps([f('a'), f('s1', 'step'), f('b')]);
  assert.equal(stepIndexOfField(steps, 'b'), 1);
  assert.equal(stepIndexOfField(steps, 'zzz'), 0);
});
