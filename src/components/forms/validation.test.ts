import assert from 'node:assert/strict';
import test from 'node:test';
// @ts-expect-error Node's type-strip runner requires the explicit TypeScript extension.
import { validateField, validateValues } from './validation.ts';
import type { FormField } from './types.ts';

const text: FormField = {
  id: 'full_name',
  type: 'text',
  label: 'الاسم',
  required: false,
  options: [],
};

const requiredEmail: FormField = {
  id: 'email',
  type: 'email',
  label: 'البريد',
  required: true,
  options: [],
};

const numberField: FormField = {
  id: 'company_size',
  type: 'number',
  label: 'الحجم',
  required: false,
  options: [],
  validation: { min: 1, max: 1000, integer: true },
};

const select: FormField = {
  id: 'resource',
  type: 'select',
  label: 'المورد',
  required: true,
  options: [
    { value: 'laravel', label: 'Laravel' },
    { value: 'nextjs', label: 'Next.js' },
  ],
};

const consent: FormField = {
  id: 'privacy_consent',
  type: 'consent',
  label: 'أوافق على سياسة الخصوصية',
  required: true,
  options: [],
};

test('required text rejects blank and accepts content', () => {
  assert.equal(validateField(requiredEmail, ''), 'البريد مطلوب.');
  assert.equal(validateField(requiredEmail, '   '), 'البريد مطلوب.');
  assert.equal(validateField(requiredEmail, 'a@b.com'), null);
});

test('email format is validated', () => {
  assert.equal(validateField(requiredEmail, 'not-an-email'), 'يرجى إدخال بريد إلكتروني صحيح.');
  assert.equal(validateField(requiredEmail, 'user@example.com'), null);
});

test('number min/max and integer rules are enforced', () => {
  assert.equal(validateField(numberField, '0'), 'يجب ألا تقل القيمة عن 1.');
  assert.equal(validateField(numberField, '2000'), 'يجب ألا تزيد القيمة عن 1000.');
  assert.equal(validateField(numberField, '12.5'), 'يرجى إدخال عدد صحيح.');
  assert.equal(validateField(numberField, '50'), null);
});

test('select rejects values outside its options', () => {
  assert.equal(validateField(select, ''), 'المورد مطلوب.');
  assert.equal(validateField(select, 'wordpress'), 'الخيار المحدد غير صالح.');
  assert.equal(validateField(select, 'laravel'), null);
});

test('required consent requires a true value', () => {
  assert.equal(validateField(consent, false), 'أوافق على سياسة الخصوصية مطلوب.');
  assert.equal(validateField(consent, undefined), 'أوافق على سياسة الخصوصية مطلوب.');
  assert.equal(validateField(consent, true), null);
});

test('text length bounds are enforced', () => {
  const f: FormField = { ...text, validation: { min_length: 2, max_length: 5 } };
  assert.equal(validateField(f, 'a'), 'يجب ألا يقل عدد الأحرف عن 2.');
  assert.equal(validateField(f, 'abcdef'), 'يجب ألا يزيد عدد الأحرف عن 5.');
  assert.equal(validateField(f, 'abc'), null);
});

test('optional fields accept empty values', () => {
  assert.equal(validateField(text, ''), null);
  assert.equal(validateField(text, undefined), null);
});

test('validateValues maps field id to error', () => {
  const errors = validateValues([requiredEmail, consent], { email: '', privacy_consent: false });
  assert.deepEqual(Object.keys(errors).sort(), ['email', 'privacy_consent']);
  assert.equal(errors.email, 'البريد مطلوب.');
});

test('file size limit is measured in kilobytes', () => {
  const upload: FormField = { id: 'cv', type: 'file', label: 'السيرة', required: false, options: [], validation: { file_size: 5000 } };
  const fourMb = new File([new Uint8Array(4 * 1024 * 1024)], 'cv.pdf', { type: 'application/pdf' });
  const sixMb = new File([new Uint8Array(6 * 1024 * 1024)], 'cv.pdf', { type: 'application/pdf' });
  assert.equal(validateField(upload, fourMb), null);
  assert.equal(validateField(upload, sixMb), 'حجم الملف كبير جداً (الحد الأقصى 5000 كيلوبايت).');
});
