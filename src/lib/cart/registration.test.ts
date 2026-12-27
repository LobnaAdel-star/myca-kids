import assert from 'node:assert/strict';
import test from 'node:test';
// @ts-expect-error Node's type-strip runner requires the explicit TypeScript extension.
import { checkoutRegistration, hasOpenEnrolment, readRegistrationDetails, registrationBody } from './registration.ts';
import type { BootcampRegistrationDetails, CartItem } from './types.ts';

const details: BootcampRegistrationDetails = { country: 'egypt', experienceLevel: 'student', contactMethod: 'phone', marketingConsent: false, privacyConsent: true };
const course: CartItem = { type: 'course', id: '1', slug: 'c', title: 'C', thumbnailUrl: null };
const bootcamp: CartItem = { type: 'bootcamp', id: '9', slug: 'b', title: 'B', thumbnailUrl: null, registration: details };

test('checkout registration uses the snake case contract', () => {
  assert.deepEqual(registrationBody(details), {
    country: 'egypt',
    experience_level: 'student',
    contact_method: 'phone',
    marketing_consent: false,
    privacy_consent: true,
  });
});

const enrolment: BootcampRegistrationDetails = { qualification: 'bachelor', startDate: '2026-12-25' };

test('open enrolment details use their own contract and survive storage', () => {
  assert.deepEqual(registrationBody(enrolment), { qualification: 'bachelor', start_date: '2026-12-25' });
  assert.deepEqual(readRegistrationDetails(JSON.parse(JSON.stringify(enrolment))), enrolment);
  assert.equal(readRegistrationDetails({ ...enrolment, startDate: '25/12/2026' }), undefined);
  assert.equal(readRegistrationDetails({ ...enrolment, qualification: '' }), undefined);
});

test('only a cart holding an open enrolment bootcamp hides coupons', () => {
  assert.equal(hasOpenEnrolment([course, bootcamp]), false);
  assert.equal(hasOpenEnrolment([course, { ...bootcamp, registration: enrolment }]), true);
  assert.equal(hasOpenEnrolment([{ ...course, registration: enrolment }]), false);
  assert.equal(hasOpenEnrolment([]), false);
});

test('only a bootcamp item contributes a registration', () => {
  assert.equal(checkoutRegistration([course]), undefined);
  assert.equal(checkoutRegistration([{ ...course, registration: details }]), undefined);
  assert.deepEqual(checkoutRegistration([course, bootcamp]), details);
  assert.equal(checkoutRegistration([{ ...bootcamp, registration: undefined }]), undefined);
});

test('an open enrolment course contributes its registration, a standard course does not', () => {
  const enrolledCourse: CartItem = { ...course, registration: enrolment };
  assert.deepEqual(checkoutRegistration([enrolledCourse]), enrolment);
  assert.equal(hasOpenEnrolment([enrolledCourse]), false);
});

test('stored registration details are validated on read', () => {
  assert.deepEqual(readRegistrationDetails(JSON.parse(JSON.stringify(details))), details);
  assert.equal(readRegistrationDetails(undefined), undefined);
  assert.equal(readRegistrationDetails({ ...details, privacyConsent: false }), undefined);
  assert.equal(readRegistrationDetails({ ...details, country: '' }), undefined);
  assert.equal(readRegistrationDetails({ ...details, country: 'x'.repeat(65) }), undefined);
  assert.equal(readRegistrationDetails({ ...details, contactMethod: 3 }), undefined);
  assert.deepEqual(readRegistrationDetails({ ...details, marketingConsent: 'yes' }), { ...details, marketingConsent: false });
});
