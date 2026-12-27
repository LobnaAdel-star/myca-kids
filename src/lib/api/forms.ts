import type { Http } from './http';
import { unwrap, type Raw } from './api';
import type {
  FormField,
  FormFieldOption,
  FormFieldType,
  FormFieldValidation,
  PublicForm,
} from '@/components/forms/types';

function str(v: unknown, fallback = ''): string {
  return typeof v === 'string' ? v : fallback;
}

function bool(v: unknown): boolean {
  return v === true || v === 1 || v === '1';
}

function num(v: unknown, fallback = 0): number {
  if (typeof v === 'number') return Number.isFinite(v) ? v : fallback;
  if (typeof v === 'string' && v.trim() !== '') {
    const n = Number(v);
    if (Number.isFinite(n)) return n;
  }
  return fallback;
}

function optionalStr(v: unknown): string | undefined {
  const s = str(v);
  return s === '' ? undefined : s;
}

const FIELD_TYPES: ReadonlySet<string> = new Set<FormFieldType>([
  'text', 'email', 'phone', 'number', 'textarea', 'url', 'hidden',
  'select', 'multi_select', 'radio', 'checkbox', 'checkbox_group',
  'date', 'time', 'datetime', 'file', 'image',
  'heading', 'paragraph', 'divider', 'step', 'consent', 'terms',
]);

function mapOptions(v: unknown): FormFieldOption[] {
  if (!Array.isArray(v)) return [];
  const out: FormFieldOption[] = [];
  for (const item of v) {
    if (!item || typeof item !== 'object') continue;
    const r = item as Record<string, unknown>;
    const value = str(r.value);
    if (value === '') continue;
    out.push({ value, label: str(r.label, value) });
  }
  return out;
}

function mapValidation(v: unknown): FormFieldValidation | undefined {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return undefined;
  const r = v as Record<string, unknown>;
  const out: FormFieldValidation = {};

  for (const key of ['min', 'max', 'min_length', 'max_length', 'file_size'] as const) {
    if (typeof r[key] === 'number' && Number.isFinite(r[key])) out[key] = r[key] as number;
  }
  for (const key of ['email', 'url', 'numeric', 'integer'] as const) {
    if (bool(r[key])) out[key] = true;
  }
  if (typeof r.regex === 'string' && r.regex) out.regex = r.regex;
  if (Array.isArray(r.in)) out.in = r.in.map(String);
  if (Array.isArray(r.not_in)) out.not_in = r.not_in.map(String);
  if (Array.isArray(r.file_types)) out.file_types = r.file_types.map(String);

  return Object.keys(out).length > 0 ? out : undefined;
}

// Types the builder no longer offers. A definition saved before that still names one, and mapping
// it to text would render a visible field the server then discards, so it is left out entirely.
const WITHDRAWN_FIELD_TYPES: ReadonlySet<string> = new Set(['password']);

function mapField(r: Raw): FormField {
  const typeValue = str(r.type);
  const type: FormFieldType = FIELD_TYPES.has(typeValue) ? (typeValue as FormFieldType) : 'text';
  return {
    id: str(r.id),
    type,
    label: str(r.label, str(r.id)),
    description: optionalStr(r.description),
    placeholder: optionalStr(r.placeholder),
    nextLabel: optionalStr(r.next_label),
    required: bool(r.required),
    default: r.default,
    validation: mapValidation(r.validation),
    options: mapOptions(r.options),
    width: optionalStr(r.width),
    hidden: bool(r.hidden),
    readonly: bool(r.readonly),
  };
}

export function mapPublicForm(r: Raw): PublicForm {
  const settings: Raw = r.settings && typeof r.settings === 'object' ? r.settings : {};
  const submit: Raw = settings.submit_button ?? {};
  const spam: Raw = settings.spam_protection ?? {};
  const turnstile: Raw = spam.turnstile ?? {};

  const display: Raw = settings.display && typeof settings.display === 'object' ? settings.display : {};

  return {
    id: num(r.id),
    name: str(r.name),
    formToken: str(r.form_token),
    fields: (Array.isArray(r.fields) ? r.fields : [])
      .filter((field) => !WITHDRAWN_FIELD_TYPES.has(str((field as Raw | null)?.type)))
      .map(mapField),
    settings: {
      display: {
        mode: display.mode === 'multi_step' ? 'multi_step' : 'single',
        progress: display.progress === 'steps' || display.progress === 'none' ? display.progress : 'bar',
        nextLabel: optionalStr(display.next_label),
        backLabel: optionalStr(display.back_label),
      },
      submitButton: {
        label: str(submit.label, 'إرسال'),
        loadingLabel: str(submit.loading_label, 'جارٍ الإرسال…'),
      },
      allowMultipleSubmissions: bool(settings.allow_multiple_submissions),
      storeSubmissions: settings.store_submissions === undefined ? true : bool(settings.store_submissions),
      spamProtection: {
        honeypot: bool(spam.honeypot),
        minimumSubmitSeconds: num(spam.minimum_submit_seconds),
        turnstile: {
          enabled: bool(turnstile.enabled),
          siteKey: str(turnstile.site_key),
        },
      },
    },
  };
}

export async function getPublicForm(
  http: Http,
  formId: number,
  previousToken?: string,
): Promise<PublicForm> {
  const body = await http<Raw>('GET', `/forms/${formId}`, {
    query: previousToken ? { token: previousToken } : undefined,
  });
  return mapPublicForm(unwrap<Raw>(body, `Form ${formId}`));
}

export interface SubmitFormBody {
  form_token: string;
  data: Record<string, unknown>;
  meta?: Record<string, string>;
  _anti_spam?: Record<string, string>;
}

export interface SubmitResult {
  submissionId: string | null;
  checkoutLink?: string;
  message: string;
  clientActions: unknown[];
}

export async function submitPublicForm(
  http: Http,
  formId: number,
  body: SubmitFormBody | FormData,
): Promise<SubmitResult> {
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
  const res = await http<Raw>(
    'POST',
    `/forms/${formId}/submit`,
    isFormData ? { rawBody: body } : { body },
  );
  const data = unwrap<Raw>(res, 'Submission');
  return {
    submissionId: data.submission_id == null ? null : String(data.submission_id),
    checkoutLink: typeof data.checkout_link === 'string' ? data.checkout_link : undefined,
    message: str(data.message),
    clientActions: Array.isArray(data.client_actions) ? data.client_actions : [],
  };
}
