import type {
  AssignmentSubmission,
  AssignmentSubmissionMode,
  LessonAssignment,
} from './types';

export const ASSIGNMENT_BODY_MAX_LENGTH = 20000;

export type AssignmentPhase =
  | 'not_submitted'
  | 'submitted'
  | 'under_review'
  | 'passed'
  | 'failed'
  | 'returned';

export type AssignmentFileRules = Pick<
  LessonAssignment,
  'allowedExtensions' | 'maxFiles' | 'maxFileKb'
>;

export interface AssignmentDraft {
  body: string;
  files: ReadonlyArray<{ name: string; size: number }>;
}

const DIGITS_LOCALE = 'ar-EG-u-nu-latn';

export function acceptsText(mode: AssignmentSubmissionMode): boolean {
  return mode !== 'file';
}

export function acceptsFiles(mode: AssignmentSubmissionMode): boolean {
  return mode !== 'text';
}

export function assignmentPhase(latest: AssignmentSubmission | null): AssignmentPhase {
  if (!latest) return 'not_submitted';
  if (latest.status === 'graded') return latest.passed ? 'passed' : 'failed';
  return latest.status;
}

export function fileExtension(name: string): string {
  const dot = name.lastIndexOf('.');
  return dot > 0 && dot < name.length - 1 ? name.slice(dot + 1).toLowerCase() : '';
}

export function formatKb(kb: number): string {
  if (kb >= 1024) {
    const mb = Math.round((kb / 1024) * 10) / 10;
    return `${mb.toLocaleString(DIGITS_LOCALE)} ميغابايت`;
  }
  return `${Math.max(1, Math.round(kb)).toLocaleString(DIGITS_LOCALE)} كيلوبايت`;
}

export function formatFileSize(bytes: number): string {
  return formatKb(bytes / 1024);
}

export function acceptAttribute(extensions: readonly string[]): string {
  return extensions.map((ext) => `.${ext}`).join(',');
}

export function validateAssignmentFiles(
  files: AssignmentDraft['files'],
  rules: AssignmentFileRules,
): string | null {
  if (files.length > rules.maxFiles) {
    return rules.maxFiles === 1
      ? 'يمكنك إرفاق ملف واحد فقط.'
      : `يمكنك إرفاق ${rules.maxFiles.toLocaleString(DIGITS_LOCALE)} ملفات كحد أقصى.`;
  }
  const allowed = new Set(rules.allowedExtensions.map((ext) => ext.toLowerCase()));
  for (const file of files) {
    if (!allowed.has(fileExtension(file.name))) {
      return `الملف «${file.name}» بامتداد غير مسموح. الامتدادات المسموحة: ${rules.allowedExtensions.join('، ')}.`;
    }
    if (file.size === 0) {
      return `الملف «${file.name}» فارغ.`;
    }
    if (file.size > rules.maxFileKb * 1024) {
      return `حجم الملف «${file.name}» يتجاوز الحد المسموح (${formatKb(rules.maxFileKb)}).`;
    }
  }
  return null;
}

export function validateAssignmentDraft(
  draft: AssignmentDraft,
  assignment: Pick<LessonAssignment, 'submissionMode'> & AssignmentFileRules,
): string | null {
  const text = acceptsText(assignment.submissionMode);
  const files = acceptsFiles(assignment.submissionMode);
  const hasBody = text && draft.body.trim() !== '';
  const hasFiles = files && draft.files.length > 0;

  if (text && draft.body.length > ASSIGNMENT_BODY_MAX_LENGTH) {
    return `الإجابة أطول من الحد المسموح (${ASSIGNMENT_BODY_MAX_LENGTH.toLocaleString(DIGITS_LOCALE)} حرف).`;
  }
  if (hasFiles) {
    const fileError = validateAssignmentFiles(draft.files, assignment);
    if (fileError) return fileError;
  }
  if (!text) return hasFiles ? null : 'أرفق ملفاً واحداً على الأقل قبل التسليم.';
  if (!files) return hasBody ? null : 'اكتب إجابتك قبل التسليم.';
  return hasBody || hasFiles ? null : 'اكتب إجابتك أو أرفق ملفاً قبل التسليم.';
}

export function formatAssignmentDate(iso: string | null, timeZone?: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  const options: Intl.DateTimeFormatOptions = {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  };
  try {
    return date.toLocaleString(DIGITS_LOCALE, timeZone ? { ...options, timeZone } : options);
  } catch {
    return date.toLocaleString(DIGITS_LOCALE, options);
  }
}

export function submitErrorMessage(error: {
  status: number;
  code: string;
  fieldErrors: Record<string, string[]> | null;
}): string | null {
  if (error.status === 409) return 'تم استلام تسليمك بالفعل';
  switch (error.code) {
    case 'ASSIGNMENT_CLOSED':
      return 'انتهت مهلة التسليم لهذا الواجب.';
    case 'ASSIGNMENT_ATTEMPTS_EXHAUSTED':
      return 'استنفدت جميع المحاولات المتاحة لهذا الواجب.';
    case 'ASSIGNMENT_PENDING_REVIEW':
      return 'تسليمك السابق ما زال قيد المراجعة. انتظر تقييم المدرّب قبل إعادة التسليم.';
    case 'ASSIGNMENT_ALREADY_PASSED':
      return 'اجتزت هذا الواجب بالفعل.';
    case 'ASSIGNMENT_LOCKED':
      return 'هذا الواجب غير متاح لك حالياً.';
    case 'ASSIGNMENT_NOT_FOUND':
      return 'لم يعد هذا الواجب متاحاً.';
  }
  if (error.fieldErrors) {
    const first = Object.values(error.fieldErrors).flat()[0];
    if (first) return first;
  }
  return null;
}
