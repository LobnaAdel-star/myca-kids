import type { FormField, FormFieldType, FormValue } from './types';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isDisplayField(type: FormFieldType): boolean {
  return type === 'heading' || type === 'paragraph' || type === 'divider' || type === 'step';
}

function isFileField(type: FormFieldType): boolean {
  return type === 'file' || type === 'image';
}

function isMultiValueField(type: FormFieldType): boolean {
  return type === 'multi_select' || type === 'checkbox_group';
}

function isBooleanField(type: FormFieldType): boolean {
  return type === 'checkbox' || type === 'consent' || type === 'terms';
}

function isFileValue(value: FormValue): value is File {
  return typeof File !== 'undefined' && value instanceof File;
}

function isBlank(value: FormValue): boolean {
  if (value === null || value === undefined) return true;
  if (typeof value === 'string') return value.trim() === '';
  if (Array.isArray(value)) return value.length === 0;
  if (isFileValue(value)) return false;
  return false;
}

function asString(value: FormValue): string {
  if (typeof value === 'string') return value;
  if (typeof value === 'number') return String(value);
  return '';
}

function asNumber(value: FormValue): number | null {
  const s = asString(value).trim();
  if (s === '') return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

function isWebUrl(s: string): boolean {
  try {
    const url = new URL(s);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

function fileMatchesTypes(file: File, allowed: string[]): boolean {
  const name = file.name.toLowerCase();
  const mime = (file.type || '').toLowerCase();
  return allowed.some((entry) => {
    const rule = entry.trim().toLowerCase();
    if (!rule) return false;
    if (rule.startsWith('.')) return name.endsWith(rule);
    if (rule.includes('/')) return rule === mime || mime.startsWith(`${rule.split('/')[0]}/`);
    return name.endsWith(`.${rule}`);
  });
}

function validateScalar(field: FormField, value: FormValue, label: string): string | null {
  const v = field.validation ?? {};
  const s = asString(value).trim();

  if (s === '') return null;

  if ((field.type === 'email' || v.email) && !EMAIL_RE.test(s)) {
    return 'يرجى إدخال بريد إلكتروني صحيح.';
  }
  if ((field.type === 'url' || v.url) && !isWebUrl(s)) {
    return 'يرجى إدخال رابط صحيح يبدأ بـ http أو https.';
  }

  const numeric = field.type === 'number' || v.numeric === true || v.integer === true;
  if (numeric) {
    const n = asNumber(value);
    if (n === null) return 'يرجى إدخال رقم صحيح.';
    if (v.integer === true && !Number.isInteger(n)) return 'يرجى إدخال عدد صحيح.';
    if (typeof v.min === 'number' && n < v.min) return `يجب ألا تقل القيمة عن ${v.min}.`;
    if (typeof v.max === 'number' && n > v.max) return `يجب ألا تزيد القيمة عن ${v.max}.`;
  } else {
    if (typeof v.min_length === 'number' && s.length < v.min_length) {
      return `يجب ألا يقل عدد الأحرف عن ${v.min_length}.`;
    }
    if (typeof v.max_length === 'number' && s.length > v.max_length) {
      return `يجب ألا يزيد عدد الأحرف عن ${v.max_length}.`;
    }
  }

  if (typeof v.regex === 'string' && v.regex) {
    let re: RegExp;
    try {
      re = new RegExp(v.regex);
    } catch {
      re = null as unknown as RegExp;
    }
    if (re && !re.test(s)) return `القيمة المدخلة لا تطابق الصيغة المطلوبة (${label}).`;
  }

  if (Array.isArray(v.in) && v.in.length > 0 && !v.in.includes(s)) {
    return 'القيمة المختارة غير صالحة.';
  }
  if (Array.isArray(v.not_in) && v.not_in.includes(s)) {
    return 'هذه القيمة غير مسموح بها.';
  }

  return null;
}

function validateChoice(field: FormField, value: FormValue): string | null {
  const options = field.options;
  if (options.length === 0) return null;
  const allowed = options.map((o) => o.value);

  if (isMultiValueField(field.type)) {
    const list = Array.isArray(value) ? value : [];
    for (const entry of list) {
      if (!allowed.includes(entry)) return 'أحد الخيارات المحددة غير صالح.';
    }
    return null;
  }

  const s = asString(value);
  if (s === '') return null;
  if (!allowed.includes(s)) return 'الخيار المحدد غير صالح.';
  return null;
}

const BYTES_PER_KB = 1024;

function validateFile(field: FormField, file: File): string | null {
  const v = field.validation;
  if (!v) return null;
  if (typeof v.file_size === 'number' && v.file_size > 0 && file.size > v.file_size * BYTES_PER_KB) {
    return `حجم الملف كبير جداً (الحد الأقصى ${v.file_size} كيلوبايت).`;
  }
  if (Array.isArray(v.file_types) && v.file_types.length > 0 && !fileMatchesTypes(file, v.file_types)) {
    return 'نوع الملف غير مدعوم.';
  }
  return null;
}

export function validateField(field: FormField, value: FormValue): string | null {
  if (isDisplayField(field.type)) return null;
  const label = field.label || field.id;

  if (field.required) {
    const missing = isBooleanField(field.type) ? value !== true : isBlank(value);
    if (missing) return `${label} مطلوب.`;
  }

  if (isBlank(value)) return null;

  if (isFileValue(value)) return validateFile(field, value);

  const choice = validateChoice(field, value);
  if (choice) return choice;

  if (isBooleanField(field.type)) return null;

  return validateScalar(field, value, label);
}

export function validateValues(
  fields: FormField[],
  values: Record<string, FormValue>,
): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const field of fields) {
    const error = validateField(field, values[field.id]);
    if (error) errors[field.id] = error;
  }
  return errors;
}

export function isInputType(type: FormFieldType): boolean {
  return !isDisplayField(type) && !isFileField(type) && type !== 'hidden';
}
