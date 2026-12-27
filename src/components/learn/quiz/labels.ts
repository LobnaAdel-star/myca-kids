export interface QuizPlural {
  one: string;
  other: string;
}

export interface QuizLabels {
  locale: 'ar' | 'en';
  format: {
    numberLocale: string;
    dateLocale: string;
    listSeparator: string;
  };
  defaultTitle: string;
  errors: {
    openFailedTitle: string;
    notFoundTitle: string;
    notEnrolled: string;
    notFound: string;
    network: string;
    submitTitle: string;
    submitFallback: string;
    submitExpiredFallback: string;
  };
  states: {
    unavailableTitle: string;
    unavailableBody: string;
    emptyTitle: string;
    emptyBody: string;
  };
  actions: {
    start: string;
    retry: string;
    previous: string;
    next: string;
    reviewAnswers: string;
    review: string;
    submit: string;
    grading: string;
    resubmit: string;
  };
  summary: {
    questions: QuizPlural;
    totalMarks: string;
    passMark: string;
    duration: string;
    unlimitedAttempts: string;
    attempts: string;
  };
  duration: {
    hour: QuizPlural;
    minute: QuizPlural;
    hoursAndMinutes: string;
  };
  best: {
    title: string;
    passedTitle: string;
    score: string;
    passedSuffix: string;
    failedSuffix: string;
  };
  timed: {
    title: string;
    body: string;
  };
  locked: {
    title: string;
    exhausted: string;
    unavailable: string;
  };
  history: {
    title: string;
    passed: string;
    failed: string;
  };
  expired: {
    title: string;
    failed: string;
    sent: string;
    sending: string;
  };
  resumed: {
    title: string;
    body: string;
  };
  navigator: {
    aria: string;
    questionAria: string;
    answered: string;
    partial: string;
    empty: string;
  };
  status: {
    position: string;
    answered: string;
    totalMarks: string;
    passMark: string;
    noTimer: string;
    timerAria: string;
    progressAria: string;
    nearEnd: string;
  };
  review: {
    title: string;
    intro: string;
    unansweredTitle: QuizPlural;
    unansweredBody: string;
    allAnsweredTitle: string;
    allAnsweredBody: string;
    noAnswer: string;
    badgeAnswered: string;
    badgePartial: string;
    badgeEmpty: string;
  };
  question: {
    multipleHint: string;
    fillHint: string;
    blank: string;
    manualHint: string;
  };
  result: {
    autoTitle: string;
    autoBody: string;
    passedTitle: string;
    failedTitle: string;
    scoreAria: string;
    scoreOf: string;
    percentagePassMark: string;
    correctCount: string;
    recorded: string;
    yourAnswer: string;
    noAttemptsTitle: string;
    noAttemptsBody: string;
  };
  notice: {
    noSave: string;
  };
}

export const ACADEMY_QUIZ_LABELS: QuizLabels = {
  locale: 'ar',
  format: {
    numberLocale: 'ar-EG-u-nu-latn',
    dateLocale: 'ar-EG-u-nu-latn',
    listSeparator: '، ',
  },
  defaultTitle: 'اختبار',
  errors: {
    openFailedTitle: 'تعذّر فتح الاختبار',
    notFoundTitle: 'الاختبار غير موجود',
    notEnrolled: 'يجب أن تكون مسجّلاً في هذه الدورة لأداء هذا الاختبار.',
    notFound: 'لا يوجد اختبار على هذا الرابط.',
    network: 'تعذّر الاتصال بالخادم. قد تكون المشكلة مؤقتة.',
    submitTitle: 'تعذّر إرسال الإجابات',
    submitFallback: 'حدث خطأ ما. أعد المحاولة بعد قليل.',
    submitExpiredFallback: 'حدث خطأ ما أثناء الإرسال. إجاباتك ما زالت محفوظة في هذه الصفحة.',
  },
  states: {
    unavailableTitle: 'الاختبار غير متاح',
    unavailableBody: 'لم تُضف أسئلة لهذا الاختبار بعد.',
    emptyTitle: 'الاختبار فارغ',
    emptyBody: 'لم يُضف أي سؤال لهذا الاختبار بعد. راجع المدرّب أو عد لاحقاً.',
  },
  actions: {
    start: 'ابدأ الاختبار',
    retry: 'إعادة المحاولة',
    previous: 'السابق',
    next: 'التالي',
    reviewAnswers: 'مراجعة الإجابات',
    review: 'مراجعة',
    submit: 'إرسال الإجابات',
    grading: 'جارٍ التصحيح…',
    resubmit: 'إعادة إرسال الإجابات',
  },
  summary: {
    questions: { one: '{count} سؤال', other: '{count} سؤال' },
    totalMarks: 'الدرجة الكلية {total}',
    passMark: 'درجة النجاح {passMark}',
    duration: 'المدة {duration}',
    unlimitedAttempts: 'محاولات غير محدودة (استخدمت {used})',
    attempts: 'المحاولات {used} / {limit}',
  },
  duration: {
    hour: { one: '{count} ساعة', other: '{count} ساعة' },
    minute: { one: '{count} دقيقة', other: '{count} دقيقة' },
    hoursAndMinutes: '{hours} و{minutes}',
  },
  best: {
    title: 'أفضل نتيجة سابقة',
    passedTitle: 'اجتزت هذا الاختبار',
    score: 'حصلت على {score} في محاولتك الأفضل',
    passedSuffix: '، وقد اجتزت الاختبار.',
    failedSuffix: '.',
  },
  timed: {
    title: 'الاختبار موقوت',
    body: 'يبدأ العدّ التنازلي فور الضغط على «{start}»، ومدته {duration}. عند انتهاء الوقت تُرسل إجاباتك تلقائياً كما هي.',
  },
  locked: {
    title: 'لا يمكنك أداء هذا الاختبار الآن',
    exhausted: 'استنفدت محاولاتك: استخدمت {used} من {limit} محاولة مسموح بها.',
    unavailable: 'هذا الاختبار غير متاح لك حالياً. راجع المدرّب إن كنت تعتقد أن هذا خطأ.',
  },
  history: {
    title: 'محاولاتك السابقة',
    passed: 'ناجح',
    failed: 'راسب',
  },
  expired: {
    title: 'انتهى وقت الاختبار',
    failed: 'توقف الاختبار عند انتهاء الوقت، ولم يكتمل إرسال إجاباتك بعد.',
    sent: 'أُرسلت إجاباتك تلقائياً كما كانت عند انتهاء الوقت.',
    sending: 'جارٍ إرسال إجاباتك…',
  },
  resumed: {
    title: 'استُؤنف الاختبار',
    body: 'إجاباتك والوقت المتبقي كما تركتهما قبل التحديث. أكمل من حيث توقفت.',
  },
  navigator: {
    aria: 'التنقل بين الأسئلة',
    questionAria: 'السؤال {number} — {state}',
    answered: 'تمت الإجابة',
    partial: 'إجابة غير مكتملة',
    empty: 'بدون إجابة',
  },
  status: {
    position: 'السؤال {position} من {total}',
    answered: 'أجبت عن {answered} من {total}',
    totalMarks: 'الدرجة الكلية {total}',
    passMark: 'النجاح {passMark}',
    noTimer: 'بدون وقت محدد',
    timerAria: 'الوقت المتبقي {time}',
    progressAria: 'نسبة الأسئلة المُجابة',
    nearEnd: 'اقترب انتهاء الوقت — ستُرسل إجاباتك تلقائياً عند وصول العدّاد إلى الصفر.',
  },
  review: {
    title: 'مراجعة قبل الإرسال',
    intro: 'راجع إجاباتك ثم أرسل. بعد الإرسال تُحتسب المحاولة ولا يمكن التراجع.',
    unansweredTitle: { one: '{count} سؤال بلا إجابة كاملة', other: '{count} سؤال بلا إجابة كاملة' },
    unansweredBody: 'الأسئلة غير المُجابة تُحتسب خاطئة. اضغط رقم السؤال للعودة إليه.',
    allAnsweredTitle: 'أجبت عن كل الأسئلة',
    allAnsweredBody: 'يمكنك الإرسال الآن.',
    noAnswer: 'لم تُجب بعد',
    badgeAnswered: 'مُجاب',
    badgePartial: 'ناقص',
    badgeEmpty: 'فارغ',
  },
  question: {
    multipleHint: 'اختر كل الإجابات الصحيحة.',
    fillHint: 'املأ الفراغات بالترتيب. المطابقة غير حسّاسة لحالة الأحرف.',
    blank: 'فراغ {number}',
    manualHint: 'هذا السؤال يُصحَّح يدوياً ولا يُحتسب في الدرجة الآلية.',
  },
  result: {
    autoTitle: 'أُرسل تلقائياً',
    autoBody: 'انتهى وقت الاختبار، فأُرسلت إجاباتك كما كانت في تلك اللحظة.',
    passedTitle: 'اجتزت الاختبار',
    failedTitle: 'لم تجتز الاختبار هذه المرة',
    scoreAria: 'نتيجتك',
    scoreOf: '{score} من {total} درجة',
    percentagePassMark: '(درجة النجاح {passMark} — {percent})',
    correctCount: 'أجبت بشكل صحيح عن {correct} من {total} سؤالاً.',
    recorded: 'تم تسجيل محاولتك، ويُحتسب الدرس مكتملاً بمجرد الإرسال.',
    yourAnswer: 'إجابتك: {answer}',
    noAttemptsTitle: 'لا توجد محاولات متبقية',
    noAttemptsBody: 'استخدمت كل محاولاتك المسموح بها لهذا الاختبار.',
  },
  notice: {
    noSave: 'تُحفظ إجاباتك تلقائيًا أثناء الاختبار، ولو حدّثت الصفحة تكمل من حيث توقفت.',
  },
};

export function pluralize(forms: QuizPlural, count: number): string {
  return count === 1 ? forms.one : forms.other;
}
