export type FormFieldType =
  | 'text'
  | 'email'
  | 'phone'
  | 'number'
  | 'textarea'
  | 'url'
  | 'hidden'
  | 'select'
  | 'multi_select'
  | 'radio'
  | 'checkbox'
  | 'checkbox_group'
  | 'date'
  | 'time'
  | 'datetime'
  | 'file'
  | 'image'
  | 'heading'
  | 'paragraph'
  | 'divider'
  | 'step'
  | 'consent'
  | 'terms';

export interface FormFieldOption {
  value: string;
  label: string;
}

export interface FormFieldValidation {
  min?: number;
  max?: number;
  min_length?: number;
  max_length?: number;
  email?: boolean;
  url?: boolean;
  numeric?: boolean;
  integer?: boolean;
  regex?: string;
  in?: string[];
  not_in?: string[];
  file_size?: number;
  file_types?: string[];
}

export interface FormField {
  id: string;
  type: FormFieldType;
  label: string;
  description?: string;
  placeholder?: string;
  nextLabel?: string;
  required: boolean;
  default?: unknown;
  validation?: FormFieldValidation;
  options: FormFieldOption[];
  width?: string;
  hidden?: boolean;
  readonly?: boolean;
}

export type FormValue = string | string[] | boolean | number | File | null | undefined;

export type FormValues = Record<string, FormValue>;

export interface PublicFormTurnstile {
  enabled: boolean;
  siteKey: string;
}

export interface PublicFormSpamProtection {
  honeypot: boolean;
  minimumSubmitSeconds: number;
  turnstile: PublicFormTurnstile;
}

export type FormDisplayMode = 'single' | 'multi_step';

export type FormDisplayOverride = FormDisplayMode | 'inherit';

export type FormProgressStyle = 'bar' | 'steps' | 'none';

export interface PublicFormDisplay {
  mode: FormDisplayMode;
  progress: FormProgressStyle;
  nextLabel?: string;
  backLabel?: string;
}

export interface PublicFormSettings {
  display: PublicFormDisplay;
  submitButton: { label: string; loadingLabel: string };
  allowMultipleSubmissions: boolean;
  storeSubmissions: boolean;
  spamProtection: PublicFormSpamProtection;
}

export interface PublicForm {
  id: number;
  name: string;
  formToken: string;
  fields: FormField[];
  settings: PublicFormSettings;
}

export function isDisplayField(type: FormFieldType): boolean {
  return type === 'heading' || type === 'paragraph' || type === 'divider' || type === 'step';
}

export function isFileField(type: FormFieldType): boolean {
  return type === 'file' || type === 'image';
}

export function isMultiValueField(type: FormFieldType): boolean {
  return type === 'multi_select' || type === 'checkbox_group';
}

export function isBooleanField(type: FormFieldType): boolean {
  return type === 'checkbox' || type === 'consent' || type === 'terms';
}

export function isFileValue(value: FormValue): value is File {
  return typeof File !== 'undefined' && value instanceof File;
}
