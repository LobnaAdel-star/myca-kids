export const FORM_COPY = {
  submitLabel: 'إرسال',
  submittingLabel: 'جارٍ الإرسال…',
  choosePlaceholder: 'اختر…',
  loadFailed: 'تعذّر تحميل النموذج. حاول مرة أخرى بعد قليل.',
  formUnavailable: 'هذا النموذج غير متاح حالياً.',
  submitFailed: 'تعذّر إرسال النموذج. حاول مرة أخرى بعد قليل.',
  validationFailed: 'يرجى تصحيح الحقول المحددة ثم إعادة الإرسال.',
  successFallback: 'تم إرسال النموذج بنجاح.',
  turnstileRequired: 'يرجى إكمال التحقق الأمني قبل الإرسال.',
  retry: 'إعادة المحاولة',
  next: 'التالي',
  back: 'السابق',
  progressLabel: 'تقدّم النموذج',
  stepOf: (current: number, total: number) => `الخطوة ${current} من ${total}`,
  openLink: 'فتح الرابط',
  tokenExpired: 'انتهت صلاحية جلسة النموذج. أعد تحميل الصفحة ثم أرسل النموذج مرة أخرى.',
  spamBlocked: 'تعذّر قبول هذا الإرسال لأسباب أمنية. إذا كنت ترى أن هذا خطأ، حاول مرة أخرى لاحقاً.',
} as const;

export const FORM_TOKEN_EXPIRED = 'FORM_TOKEN_EXPIRED';
export const FORM_SPAM_BLOCKED = 'FORM_SPAM_BLOCKED';

function minutesLabel(minutes: number): string {
  if (minutes === 1) return 'دقيقة واحدة';
  if (minutes === 2) return 'دقيقتين';
  if (minutes <= 10) return `${minutes} دقائق`;
  return `${minutes} دقيقة`;
}

export function rateLimitedMessage(retryAfterSeconds: number | null): string {
  if (retryAfterSeconds === null || retryAfterSeconds <= 0) {
    return 'وصلت إلى الحد المسموح من المحاولات. انتظر قليلاً ثم حاول مرة أخرى.';
  }
  if (retryAfterSeconds < 60) {
    return 'وصلت إلى الحد المسموح من المحاولات. حاول مرة أخرى بعد أقل من دقيقة.';
  }
  return `وصلت إلى الحد المسموح من المحاولات. حاول مرة أخرى بعد ${minutesLabel(Math.ceil(retryAfterSeconds / 60))}.`;
}
