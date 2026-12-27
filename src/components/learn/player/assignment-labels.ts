export interface AssignmentLabels {
  locale: 'ar' | 'en';
  phase: {
    notSubmitted: string;
    submitted: string;
    underReview: string;
    passed: string;
    failed: string;
    returned: string;
  };
  timeline: {
    submitted: string;
    underReview: string;
    returned: string;
    graded: string;
    grading: string;
  };
  badge: {
    late: string;
    deadlinePassed: string;
    lateUntil: string;
    lateAccepted: string;
  };
  load: {
    errorTitle: string;
    notFoundTitle: string;
    notFoundBody: string;
    lockedFallback: string;
    checkConnection: string;
    retry: string;
  };
  overview: {
    due: string;
    noDeadline: string;
    passScore: string;
    passOutOf: string;
    attempts: string;
    attemptsUnlimited: string;
    attemptsOf: string;
    completionOnSubmit: string;
    completionOnPass: string;
    noInstructions: string;
  };
  latest: {
    title: string;
    gradeLabel: string;
    passedTitle: string;
    failedTitle: string;
    returnedTitle: string;
    returnedHint: string;
    receivedTitle: string;
    receivedBody: string;
    retryHint: string;
    retryHintLeft: string;
  };
  blocked: {
    exhaustedTitle: string;
    exhaustedBody: string;
    closedTitle: string;
    closedBody: string;
  };
  feedback: {
    title: string;
    from: string;
  };
  history: {
    title: string;
    errorTitle: string;
    empty: string;
    emptyDescription: string;
    attempt: string;
    submittedAt: string;
  };
  form: {
    submitTitle: string;
    resubmitTitle: string;
    attemptOf: string;
    attemptUnlimited: string;
    answer: string;
    files: string;
    fileRules: string;
    listSeparator: string;
    fileUnitSingular: string;
    fileUnitPlural: string;
    chooseFiles: string;
    removeFile: string;
    lateBody: string;
    submitError: string;
    sending: string;
    submit: string;
  };
}

export const ACADEMY_ASSIGNMENT_LABELS: AssignmentLabels = {
  locale: 'ar',
  phase: {
    notSubmitted: 'لم يُسلَّم',
    submitted: 'تم التسليم',
    underReview: 'قيد المراجعة',
    passed: 'ناجح',
    failed: 'لم يجتز',
    returned: 'أُعيد للتعديل',
  },
  timeline: {
    submitted: 'تم التسليم',
    underReview: 'قيد المراجعة',
    returned: 'أُعيد للتعديل',
    graded: 'تم التقييم',
    grading: 'التقييم',
  },
  badge: {
    late: 'متأخر',
    deadlinePassed: 'انتهى موعد التسليم',
    lateUntil: 'متأخر — يُقبل التسليم حتى {until}',
    lateAccepted: 'متأخر — التسليم المتأخر مقبول',
  },
  load: {
    errorTitle: 'تعذّر تحميل الواجب',
    notFoundTitle: 'الواجب غير متاح',
    notFoundBody: 'لم يُعِدّ المدرّب هذا الواجب بعد. عُد إليه لاحقاً.',
    lockedFallback: 'هذا الواجب غير متاح لك حالياً.',
    checkConnection: 'تحقّق من اتصالك ثم أعد المحاولة.',
    retry: 'إعادة المحاولة',
  },
  overview: {
    due: 'موعد التسليم',
    noDeadline: 'بدون موعد نهائي',
    passScore: 'درجة النجاح',
    passOutOf: '{pass} من {max}',
    attempts: 'المحاولات المستخدمة',
    attemptsUnlimited: '{used} — غير محدودة',
    attemptsOf: '{used} من {max}',
    completionOnSubmit: 'يُحتسب هذا الدرس مكتملاً عند تسليم الواجب.',
    completionOnPass: 'يُحتسب هذا الدرس مكتملاً عند اجتياز الواجب.',
    noInstructions: 'لم يُضِف المدرّب تعليمات لهذا الواجب.',
  },
  latest: {
    title: 'آخر تسليم — المحاولة {attempt}',
    gradeLabel: 'الدرجة:',
    passedTitle: 'أحسنت! اجتزت هذا الواجب.',
    failedTitle: 'لم تبلغ درجة النجاح في هذه المحاولة.',
    returnedTitle: 'أعاد المدرّب تسليمك للتعديل.',
    returnedHint: 'راجع الملاحظات ثم أعد التسليم.',
    receivedTitle: 'تم استلام تسليمك',
    receivedBody: 'سيراجعه المدرّب ويُقيّمه، وسيصلك إشعار عند صدور النتيجة.',
    retryHint: 'يمكنك إعادة المحاولة.',
    retryHintLeft: 'يمكنك إعادة المحاولة. المحاولات المتبقية: {left}.',
  },
  blocked: {
    exhaustedTitle: 'استنفدت جميع المحاولات',
    exhaustedBody: 'لم يعد بإمكانك تسليم هذا الواجب مرة أخرى.',
    closedTitle: 'أُغلق التسليم',
    closedBody: 'انتهت مهلة التسليم لهذا الواجب ولم يعد يقبل تسليمات جديدة.',
  },
  feedback: {
    title: 'ملاحظات المدرّب',
    from: 'ملاحظات المدرّب — {grader}',
  },
  history: {
    title: 'سجلّ المحاولات',
    errorTitle: 'تعذّر تحميل سجلّ المحاولات',
    empty: 'لا توجد محاولات بعد',
    emptyDescription: 'ستظهر هنا تسليماتك وتقييماتها بعد أول تسليم.',
    attempt: 'المحاولة {attempt}',
    submittedAt: 'سُلِّم في {at}',
  },
  form: {
    submitTitle: 'تسليم الواجب',
    resubmitTitle: 'إعادة التسليم',
    attemptOf: 'المحاولة {attempt} من {total}',
    attemptUnlimited: 'المحاولة {attempt} — محاولات غير محدودة',
    answer: 'إجابتك',
    files: 'الملفات المرفقة',
    fileRules: 'الامتدادات المسموحة: {extensions} · الحد الأقصى {count} {unit} · حجم الملف حتى {size}',
    listSeparator: '، ',
    fileUnitSingular: 'ملف',
    fileUnitPlural: 'ملفات',
    chooseFiles: 'اختر ملفات',
    removeFile: 'إزالة {name}',
    lateBody: 'ما زال التسليم مقبولاً، لكنه سيُسجَّل متأخراً.',
    submitError: 'تعذّر إرسال التسليم. تحقّق من اتصالك ثم أعد المحاولة.',
    sending: 'جارٍ الإرسال…',
    submit: 'إرسال التسليم',
  },
};

export function fillLabel(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (placeholder, key: string) => values[key] ?? placeholder);
}
