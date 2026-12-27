export interface LearnLabels {
  booklets: { title: string; description: string };
  outline: {
    courseCompletion: string;
    progressAria: string;
    duration: string;
    lessons: string;
    sections: string;
    outlineAria: string;
    itemSingular: string;
    itemPlural: string;
    emptySection: string;
    quizBadge: string;
    assignmentBadge: string;
    navAria: string;
  };
  units: { hours: string; minutes: string };
  contentTypes: {
    video: string;
    audio: string;
    document: string;
    image: string;
    iframe: string;
    quiz: string;
    text: string;
  };
  previewOnly: string;
  locked: { title: string; fallback: string };
  lesson: {
    saveError: string;
    previewBadge: string;
    completedBadge: string;
    completed: string;
    markComplete: string;
    updateError: string;
    unsupportedBrowser: string;
    downloadFile: string;
    contentUnavailableTitle: string;
    contentUnavailableBody: string;
    files: string;
    unavailableDownload: string;
    videoUnavailableTitle: string;
    videoUnavailableBody: string;
    loadFailedBody: string;
    lockedFallback: string;
    fullscreen: string;
    exitFullscreen: string;
  };
  enrollment: {
    title: string;
    withCourse: string;
    withoutCourse: string;
    viewCourse: string;
    myCourses: string;
  };
  finished: {
    graduated: string;
    finished: string;
    certificateReady: string;
    certificatePending: string;
    downloadCertificate: string;
    refreshing: string;
    refresh: string;
  };
}

export const ACADEMY_LEARN_LABELS: LearnLabels = {
  booklets: {
    title: 'كتيبات الدورة',
    description: 'مشمولة مع دورتك، وتُقرأ داخل الموقع.',
  },
  outline: {
    courseCompletion: 'نسبة اكتمال الدورة',
    progressAria: 'تقدّم الدورة',
    duration: 'المدة',
    lessons: 'الدروس',
    sections: 'الأقسام',
    outlineAria: 'منهج الدورة',
    itemSingular: 'عنصر',
    itemPlural: 'عناصر',
    emptySection: 'لا توجد عناصر في هذا القسم بعد.',
    quizBadge: 'اختبار',
    assignmentBadge: 'واجب',
    navAria: 'التنقّل بين الدروس',
  },
  units: { hours: 'س', minutes: 'د' },
  contentTypes: {
    video: 'فيديو',
    audio: 'صوت',
    document: 'ملف',
    image: 'صورة',
    iframe: 'محتوى مضمّن',
    quiz: 'اختبار',
    text: 'قراءة',
  },
  previewOnly: 'هذا الدرس متاح للمسجّلين في الدورة فقط.',
  locked: {
    title: 'هذا الدرس مقفل',
    fallback: 'لا تملك صلاحية الوصول إلى هذا الدرس بعد. أكمِل الدروس السابقة لفتحه.',
  },
  lesson: {
    saveError: 'تعذّر حفظ حالة الدرس. أعد المحاولة بعد قليل.',
    previewBadge: 'معاينة مجانية',
    completedBadge: 'مكتمل',
    completed: 'تم الإكمال',
    markComplete: 'وضع علامة مكتمل',
    updateError: 'تعذّر تحديث حالة الدرس',
    unsupportedBrowser: 'لا يدعم متصفحك عرض الملفات مباشرة.',
    downloadFile: 'نزّل الملف',
    contentUnavailableTitle: 'المحتوى غير متاح',
    contentUnavailableBody: 'لا يوجد محتوى منشور لهذا الدرس بعد. راجع بقيّة دروس الدورة أو عد لاحقاً.',
    files: 'ملفات الدرس',
    unavailableDownload: 'غير متاح للتنزيل',
    videoUnavailableTitle: 'الفيديو غير متاح',
    videoUnavailableBody: 'لم يُرفع فيديو لهذا الدرس بعد. راجع بقيّة محتوى الدرس أو عد لاحقاً.',
    loadFailedBody: 'تعذّر تحميل محتوى هذا الدرس حالياً. يرجى تحديث الصفحة بعد قليل.',
    lockedFallback: 'هذا الدرس غير متاح لك حالياً.',
    fullscreen: 'ملء الشاشة',
    exitFullscreen: 'إنهاء ملء الشاشة',
  },
  enrollment: {
    title: 'سجّل لبدء التعلّم',
    withCourse: 'لم تسجّل في "{title}" بعد. سجّل لفتح الدروس وتتبّع تقدّمك والحصول على شهادتك.',
    withoutCourse: 'لم تسجّل في هذه الدورة بعد. سجّل لفتح الدروس وتتبّع تقدّمك.',
    viewCourse: 'عرض الدورة والتسجيل',
    myCourses: 'دوراتي',
  },
  finished: {
    graduated: 'مبروك التخرّج!',
    finished: 'أكملت جميع الدروس',
    certificateReady: 'استلم شهادتك الآن واحتفل بإنجازك.',
    certificatePending: 'يجري احتساب نتيجتك النهائية وإصدار شهادتك، وقد يستغرق ذلك لحظات. حدّث الحالة بعد قليل.',
    downloadCertificate: 'تهانينا! حمّل شهادتك الآن',
    refreshing: 'جارٍ التحديث…',
    refresh: 'تحديث الحالة',
  },
};
