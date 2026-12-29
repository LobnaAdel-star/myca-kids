import assert from 'node:assert/strict';
import test from 'node:test';
import {
  courseRedirectTarget,
  isInCategorySet,
  isKidsPath,
  kidsCourseHref,
  kidsCoursesHref,
  kidsLandingHref,
  kidsLearnHref,
  kidsPath,
  kidsTelecomAboutHref,
  kidsTelecomLandingHref,
  learnRedirectTarget,
  subtreeIds,
} from './routing.ts';

const tree = [
  { id: 1, children: [{ id: 2, children: [{ id: 3 }] }] },
  { id: 19, children: [{ id: 20, children: [{ id: 21 }] }] },
];

test('kids URLs are under /kids only', () => {
  assert.equal(kidsPath(''), '/kids');
  assert.equal(kidsCoursesHref(), '/kids/courses');
  assert.equal(kidsCourseHref('telecom for kids'), '/kids/courses/telecom%20for%20kids');
});

test('kidsLearnHref maps the course root and a lesson', () => {
  assert.equal(kidsLearnHref('telecom', null), '/kids/learn/telecom');
  assert.equal(kidsLearnHref('telecom', '7'), '/kids/learn/telecom/7');
  assert.equal(kidsLearnHref('telecom', 'lesson/1'), '/kids/learn/telecom/lesson%2F1');
});

test('kidsLandingHref maps landing slugs under /kids/landing', () => {
  assert.equal(kidsTelecomLandingHref(), '/kids/landing/telecom');
  assert.equal(kidsTelecomAboutHref(), '/kids/landing/telecom/about');
  assert.equal(kidsLandingHref('ai kids'), '/kids/landing/ai%20kids');
});

test('subtreeIds collects the root and its descendants only', () => {
  assert.deepEqual([...subtreeIds(tree, '19')].sort(), ['19', '20', '21']);
  assert.deepEqual([...subtreeIds(tree, '21')], ['21']);
  assert.equal(subtreeIds(tree, '99').size, 0);
});

test('subtreeIds tolerates flat lists without children', () => {
  assert.deepEqual([...subtreeIds([{ id: 19 }], '19')], ['19']);
});

test('isInCategorySet matches the category or the subcategory', () => {
  const kids = subtreeIds(tree, '19');
  assert.equal(isInCategorySet({ slug: 'a', category: { id: 21 }, subCategory: null }, kids), true);
  assert.equal(isInCategorySet({ slug: 'a', category: { id: 1 }, subCategory: { id: 20 } }, kids), true);
  assert.equal(isInCategorySet({ slug: 'a', category: { id: 2 }, subCategory: null }, kids), false);
});

test('a kids course redirects to its kids course page', () => {
  const kids = subtreeIds(tree, '19');
  const course = { slug: 'telecom', category: { id: 21 }, subCategory: null };
  assert.equal(courseRedirectTarget(course, kids), '/kids/courses/telecom');
});

test('a kids course reached through its subcategory redirects to the same kids page', () => {
  const kids = subtreeIds(tree, '19');
  const course = { slug: 'wireless', category: { id: 1 }, subCategory: { id: 20 } };
  assert.equal(courseRedirectTarget(course, kids), '/kids/courses/wireless');
});

test('a course outside the kids subtree is not redirected', () => {
  const kids = subtreeIds(tree, '19');
  assert.equal(
    courseRedirectTarget({ slug: 'networks', category: { id: 2 }, subCategory: null }, kids),
    null,
  );
});

test('no course redirect happens when the kids category is unknown', () => {
  const course = { slug: 'telecom', category: { id: 19 }, subCategory: null };
  assert.equal(courseRedirectTarget(course, new Set()), null);
});

test('a kids lesson from the academy learn path redirects to the kids learn path', () => {
  const kids = subtreeIds(tree, '19');
  const course = { slug: 'telecom', category: { id: 21 }, subCategory: null };
  assert.equal(learnRedirectTarget(course, kids, 'lesson 1'), '/kids/learn/telecom/lesson%201');
});

test('a kids course root redirects to the kids learn root without a lesson', () => {
  const kids = subtreeIds(tree, '19');
  const course = { slug: 'wireless', category: { id: 20 }, subCategory: null };
  assert.equal(learnRedirectTarget(course, kids, null), '/kids/learn/wireless');
});

test('an academy course is not redirected to kids learning', () => {
  const kids = subtreeIds(tree, '19');
  assert.equal(learnRedirectTarget({ slug: 'networks', category: { id: 2 }, subCategory: null }, kids, 'x'), null);
});

test('no learning redirect happens when the kids category is unknown', () => {
  const course = { slug: 'telecom', category: { id: 19 }, subCategory: null };
  assert.equal(learnRedirectTarget(course, new Set(), null), null);
});

test('isKidsPath matches /kids and its children only', () => {
  assert.equal(isKidsPath('/kids'), true);
  assert.equal(isKidsPath('/kids/courses/telecom'), true);
  assert.equal(isKidsPath('/kidsx'), false);
  assert.equal(isKidsPath('/courses/kids'), false);
  assert.equal(isKidsPath('/en/kids'), false);
});
