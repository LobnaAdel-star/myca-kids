import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { LandingPage } from '../cms/types';
// @ts-expect-error Node's type-strip runner requires the explicit TypeScript extension.
import { bootcampFacts, courseFacts, courseHeroImage, landingPathFor, nextStartDate, resolveLanding } from './resolve.ts';
// @ts-expect-error Node's type-strip runner requires the explicit TypeScript extension.
import { landingCopy } from './copy.ts';

const page = (title: string, sections: LandingPage['sections']): LandingPage => ({
  title,
  slug: 'slug',
  bootcampSlug: 'slug',
  language: 'ar',
  sections,
  seo: null,
});

const fallback = page('fallback', [{ _type: 'heroLandingSection' }]);
const defaults = page('defaults', [
  { _type: 'heroLandingSection', title: 'default hero' },
  { _type: 'statsLandingSection', title: 'default stats' },
  { _type: 'textLandingSection', title: 'default text' },
  { _type: 'faqLandingSection', title: 'default faq' },
  { _type: 'ctaLandingSection', title: 'default cta' },
]);
const typesOf = (landing: LandingPage) => landing.sections.map((section) => section._type);

test('an independent page is exactly its published sections, with nothing added from the defaults', () => {
  const published = { ...page('published', [{ _type: 'faqLandingSection', title: 'own faq' }, { _type: 'heroLandingSection', title: 'own hero' }]), management: 'independent' };
  const resolved = resolveLanding(published, defaults);
  assert.deepEqual(typesOf(resolved.page), ['faqLandingSection', 'heroLandingSection']);
  assert.equal(resolved.isTemporary, false);
  assert.equal(typesOf(resolveLanding({ ...published, management: null }, defaults).page).length, defaults.sections.length);
});

test('an unpublished independent page falls back to the whole default page', () => {
  const resolved = resolveLanding({ ...page('empty', []), management: 'independent' }, defaults);
  assert.deepEqual(typesOf(resolved.page), typesOf(defaults));
  assert.equal(resolved.isTemporary, true);
});

test('a page overrides only the texts it sets and leaves the shared copy untouched', () => {
  const base = landingCopy('ar');
  const own = landingCopy('ar', { benefitsBadge: ' Own badge ', curriculumFocus: 'Own focus', planLectures: '', navLab: null });
  assert.equal(own.benefitsBadge, 'Own badge');
  assert.equal(own.curriculum.specialised, 'Own focus');
  assert.equal(own.plan.lectures, base.plan.lectures);
  assert.equal(own.nav.lab, base.nav.lab);
  assert.equal(landingCopy('ar').benefitsBadge, base.benefitsBadge);
  assert.equal(landingCopy('ar', null), base);
});

test('published content wins and is not temporary', () => {
  const published = page('published', [{ _type: 'heroLandingSection' }]);
  assert.deepEqual(resolveLanding(published, fallback), { page: published, isTemporary: false });
});

test('missing or empty published content uses the temporary fallback', () => {
  const temporary = { page: { ...fallback, sections: [{ _type: 'heroLandingSection', isDefault: true }] }, isTemporary: true };
  assert.deepEqual(resolveLanding(null, fallback), temporary);
  assert.deepEqual(resolveLanding(page('empty', []), fallback), temporary);
});

test('missing section types are completed from the defaults in their designed place', () => {
  const hero = { _type: 'heroLandingSection', title: 'live hero' } as const;
  const cta = { _type: 'ctaLandingSection', title: 'live cta' } as const;
  const { page: completed, isTemporary } = resolveLanding(page('published', [hero, cta]), defaults);
  assert.equal(isTemporary, false);
  assert.deepEqual(typesOf(completed), ['heroLandingSection', 'statsLandingSection', 'textLandingSection', 'faqLandingSection', 'ctaLandingSection']);
  assert.equal(completed.sections[0], hero);
  assert.equal(completed.sections[4], cta);
  assert.deepEqual(completed.sections.map((section) => Boolean(section.isDefault)), [false, true, true, true, false]);
});

test('a published section of a type replaces its default and keeps the editor order', () => {
  const faq = { _type: 'faqLandingSection', title: 'live faq' } as const;
  const hero = { _type: 'heroLandingSection', title: 'live hero' } as const;
  const { page: completed } = resolveLanding(page('published', [faq, hero]), defaults);
  assert.deepEqual(typesOf(completed).filter((type) => type === 'faqLandingSection' || type === 'heroLandingSection'), ['faqLandingSection', 'heroLandingSection']);
  assert.equal(completed.sections.filter((section) => section._type === 'faqLandingSection').length, 1);
  assert.equal(completed.sections.find((section) => section._type === 'faqLandingSection'), faq);
});

test('a section hidden in the document is not restored from the defaults', () => {
  const published = { ...page('published', [{ _type: 'heroLandingSection' }]), hiddenSections: ['textLandingSection' as const] };
  assert.equal(typesOf(resolveLanding(published, defaults).page).includes('textLandingSection'), false);
});

test('completing a page leaves the published and default pages untouched', () => {
  const published = page('published', [{ _type: 'heroLandingSection' }]);
  const before = JSON.stringify([published, defaults]);
  resolveLanding(published, defaults);
  assert.equal(JSON.stringify([published, defaults]), before);
});

test('facts omit whatever the API did not supply and follow the page language', () => {
  const none = { durationLabel: null, startDate: null, endDate: null, startTime: null, endTime: null, registrationDeadline: null, locations: [] };
  const source = { ...none, startDate: '2027-01-01', endDate: '2027-02-01', locations: [{ name: 'A' }, { name: 'B' }] };
  assert.deepEqual(bootcampFacts(none, landingCopy('ar')), []);
  assert.deepEqual(bootcampFacts(source, landingCopy('ar')), [
    { key: 'date', label: 'التاريخ', value: '2027-01-01 إلى 2027-02-01' },
    { key: 'location', label: 'المكان', value: 'A، B' },
  ]);
  assert.deepEqual(bootcampFacts(source, landingCopy('en')), [
    { key: 'date', label: 'Dates', value: '2027-01-01 to 2027-02-01' },
    { key: 'location', label: 'Location', value: 'A, B' },
  ]);
});

test('the start date shown is the earliest one still offered', () => {
  const enrolment = (startDates: string[]) => ({ startDate: '2026-12-27', openEnrolment: { startDates, qualifications: [] } });
  assert.equal(nextStartDate(enrolment(['2027-01-01', '2026-12-27'])), '2026-12-27');
  assert.equal(nextStartDate(enrolment(['2027-01-01'])), '2027-01-01');
  assert.equal(nextStartDate({ startDate: '2026-12-27', openEnrolment: null }), '2026-12-27');
  assert.equal(nextStartDate({ startDate: null, openEnrolment: null }), null);
});

test('landing URLs encode course and bootcamp slugs as one segment', () => {
  const slug = 'دورة-إدارة-المشاريع-الاحترافية-pmp';
  assert.equal(landingPathFor(slug, 'course'), `/courses/${encodeURIComponent(slug)}/landing`);
  assert.equal(landingPathFor('network'), '/bootcamps/network');
  assert.equal(landingPathFor('معسكر'), `/bootcamps/${encodeURIComponent('معسكر')}`);
});

test('course facts show duration without bootcamp schedule facts', () => {
  const wording = landingCopy('en', undefined, 'course');
  assert.deepEqual(courseFacts({ durationMinutes: 90 }, wording), [
    { key: 'duration', label: 'Duration', value: '1 hr 30 min' },
  ]);
  assert.deepEqual(courseFacts({ durationMinutes: 0 }, wording), []);
  assert.equal(landingCopy('ar', undefined, 'course').bootcampsLabel, 'الدورات');
  assert.equal(landingCopy('ar').bootcampsLabel, 'المعسكرات');
});

test('a Laravel thumbnail replaces fallback hero art without overriding Sanity art', () => {
  const sections: LandingPage['sections'] = [
    { _type: 'heroLandingSection', isDefault: true, image: { src: '/fallback', alt: 'Fallback' } },
    { _type: 'heroLandingSection', image: { src: '/published', alt: 'Published' } },
  ];
  const original = page('course', sections);
  const resolved = courseHeroImage(original, { thumbnailUrl: '/course', title: 'Laravel course' });
  assert.deepEqual(resolved.sections.map((section) => section.image), [
    { src: '/course', alt: 'Laravel course' },
    { src: '/published', alt: 'Published' },
  ]);
  assert.equal(courseHeroImage(original, { thumbnailUrl: null, title: 'Laravel course' }), original);
});
