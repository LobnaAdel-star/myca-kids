import type { CourseLevel, ItemType } from '@/lib/api/types';

export type DurationUnit = 'minute' | 'hour' | 'day' | 'week' | 'month';
export type BenefitKey = 'content' | 'support' | 'career' | 'certificate';
export type ReviewKind = 'course' | 'booklet';

export interface DurationForms {
  one: string;
  two: string;
  few: string;
  many: string;
}

export interface BenefitCopy {
  title: string;
  description: string;
}

export interface ReviewKindCopy {
  heading: string;
  signInTitle: string;
  signInBody: string;
  formTitle: string;
  gateTitle: string;
  gateBody: string;
  emptyDescription: string;
}

export interface CourseDetailLabels {
  locale: 'ar' | 'en';
  numberLocale: string;
  tabs: {
    overview: string;
    content: string;
    reviews: string;
  };
  overview: {
    emptyTitle: string;
    emptyDescription: string;
    categories: string;
    benefitsHeading: string;
    benefits: Record<BenefitKey, BenefitCopy>;
    booklets: { heading: string; description: string };
    instructor: string;
  };
  curriculum: {
    heading: string;
    emptyTitle: string;
    emptyDescription: string;
    sectionSingular: string;
    sectionPlural: string;
    itemSingular: string;
    itemPlural: string;
    itemTypes: Record<ItemType, string>;
    showAll: string;
    collapseAll: string;
    statusCompleted: string;
    statusPreview: string;
    statusAvailable: string;
    statusSignIn: string;
    lockedLabel: string;
  };
  reviews: {
    kinds: Record<ReviewKind, ReviewKindCopy>;
    signIn: string;
    editingTitle: string;
    edit: string;
    remove: string;
    deleteFailed: string;
    loadFailedTitle: string;
    loadFailedFallback: string;
    emptyTitle: string;
    noOtherReviews: string;
  };
  enroll: {
    checking: string;
    progressLabel: string;
    progressAria: string;
    continueLearning: string;
    startLearning: string;
    myCourses: string;
    enrolling: string;
    enrollFree: string;
    enrollFailedTitle: string;
    enrollFailed: string;
    signInContinue: string;
    createAccount: string;
  };
  features: {
    duration: string;
    lectures: string;
    level: string;
    students: string;
    rating: string;
    noRatings: string;
    levels: Record<CourseLevel, string>;
    durationUnits: Record<DurationUnit, DurationForms>;
    durationShort: { hours: string; minutes: string; hoursMinutes: string };
  };
  cart: {
    goToCourse: string;
    inCart: string;
    removeFromCart: string;
    addToCart: string;
    buyNow: string;
    cartFull: string;
  };
}

export const ACADEMY_COURSE_DETAIL_LABELS: CourseDetailLabels = {
  locale: 'ar',
  numberLocale: 'ar-EG-u-nu-latn',
  tabs: {
    overview: 'نظرة عامة',
    content: 'المحتوى',
    reviews: 'التقييمات',
  },
  overview: {
    emptyTitle: 'لا يوجد وصف بعد',
    emptyDescription:
      'لم يُضِف المدرّب نظرة عامة لهذه الدورة. اطّلع على تبويب المحتوى لمعرفة ما تتضمّنه.',
    categories: 'الفئات',
    benefitsHeading: 'امتلك أدوات النجاح مع هذه الدورة',
    benefits: {
      content: {
        title: 'محتوى شامل ومحدث',
        description: 'منهج متكامل يشمل أحدث المفاهيم والتقنيات في هندسة الاتصالات.',
      },
      support: {
        title: 'دعم وإرشاد مستمر',
        description: 'يمكنك التواصل مع المدربين بشكل مباشر أثناء الورش.',
      },
      career: {
        title: 'تأهيل لسوق العمل',
        description: 'طوّر مهاراتك لتكون مستعدًا لمتطلبات وظائف هندسة الاتصالات الحديثة.',
      },
      certificate: {
        title: 'شهادة معتمدة',
        description:
          'شهادة معتمدة تعزز فرصك في التوظيف وتفتح لك آفاقًا على المستوى المحلي والدولي.',
      },
    },
    booklets: {
      heading: 'كتيبات مجانية مع هذه الدورة',
      description: 'تُضاف إلى مكتبتك تلقائيًا ما دام وصولك إلى الدورة قائمًا.',
    },
    instructor: 'المدرّب',
  },
  curriculum: {
    heading: 'محتوى الدورة',
    emptyTitle: 'المنهج قيد الإعداد',
    emptyDescription: 'لا يزال المدرّب يُعِدّ محتوى هذه الدورة. يُرجى العودة قريباً.',
    sectionSingular: 'قسم',
    sectionPlural: 'أقسام',
    itemSingular: 'عنصر',
    itemPlural: 'عناصر',
    itemTypes: {
      lesson: 'درس',
      quiz: 'اختبار',
      assignment: 'واجب',
    },
    showAll: 'عرض جميع العناصر ({count})',
    collapseAll: 'طيّ الكل',
    statusCompleted: 'مكتمل',
    statusPreview: 'معاينة مجانية',
    statusAvailable: 'متاح',
    statusSignIn: 'سجّل للوصول',
    lockedLabel: 'مقفل — $سجّل للوصول',
  },
  reviews: {
    kinds: {
      course: {
        heading: 'آراء المتدربين',
        signInTitle: 'سجّل الدخول لتقييم الدورة',
        signInBody: 'التقييمات مفتوحة للمشتركين في الدورة. سجّل الدخول للمتابعة.',
        formTitle: 'شاركنا رأيك في الدورة',
        gateTitle: 'التقييم متاح للمشتركين في الدورة',
        gateBody:
          'يمكنك كتابة تقييم بعد الاشتراك في هذه الدورة. اشترك أولًا ثم عُد إلى هنا لمشاركة رأيك.',
        emptyDescription: 'كن أول من يشارك رأيه في هذه الدورة.',
      },
      booklet: {
        heading: 'آراء القرّاء',
        signInTitle: 'سجّل الدخول لتقييم الكتيب',
        signInBody: 'التقييمات مفتوحة لقرّاء الكتيب. سجّل الدخول للمتابعة.',
        formTitle: 'شاركنا رأيك في الكتيب',
        gateTitle: 'التقييم متاح لقرّاء الكتيب',
        gateBody:
          'يمكنك كتابة تقييم بعد الحصول على هذا الكتيب. احصل عليه أولًا ثم عُد إلى هنا لمشاركة رأيك.',
        emptyDescription: 'كن أول من يشارك رأيه في هذا الكتيب.',
      },
    },
    signIn: 'تسجيل الدخول',
    editingTitle: 'تعديل تقييمك',
    edit: 'تعديل',
    remove: 'حذف',
    deleteFailed: 'تعذّر حذف التقييم. حاول مرة أخرى.',
    loadFailedTitle: 'تعذّر تحميل التقييمات',
    loadFailedFallback: 'حاول تحديث الصفحة.',
    emptyTitle: 'لا توجد تقييمات بعد',
    noOtherReviews: 'لا توجد تقييمات أخرى على هذه الصفحة.',
  },
  enroll: {
    checking: 'جارٍ التحقّق…',
    progressLabel: 'نسبة اكتمال الدورة',
    progressAria: 'تقدّمك في الدورة',
    continueLearning: 'تابع التعلّم',
    startLearning: 'ابدأ التعلّم',
    myCourses: 'دوراتي',
    enrolling: 'جارٍ التسجيل…',
    enrollFree: 'سجّل مجاناً',
    enrollFailedTitle: 'تعذّر التسجيل',
    enrollFailed: 'تعذّر إتمام التسجيل. أعد المحاولة بعد قليل.',
    signInContinue: 'سجّل الدخول للمتابعة',
    createAccount: 'إنشاء حساب',
  },
  features: {
    duration: 'المدة',
    lectures: 'المحاضرات',
    level: 'المستوى',
    students: 'المسجّلون',
    rating: 'تقييم',
    noRatings: 'لا توجد تقييمات بعد',
    levels: {
      beginner: 'مبتدئ',
      intermediate: 'متوسّط',
      advanced: 'متقدّم',
      all_levels: 'كل المستويات',
    },
    durationUnits: {
      minute: { one: 'دقيقة', two: 'دقيقتان', few: 'دقائق', many: 'دقيقة' },
      hour: { one: 'ساعة', two: 'ساعتان', few: 'ساعات', many: 'ساعة' },
      day: { one: 'يوم', two: 'يومان', few: 'أيام', many: 'يوماً' },
      week: { one: 'أسبوع', two: 'أسبوعان', few: 'أسابيع', many: 'أسبوعاً' },
      month: { one: 'شهر', two: 'شهران', few: 'أشهر', many: 'شهراً' },
    },
    durationShort: {
      hours: '{hours} س',
      minutes: '{minutes} د',
      hoursMinutes: '{hours} س {minutes} د',
    },
  },
  cart: {
    goToCourse: 'انتقل إلى الدورة',
    inCart: 'في سلّتك — أكمل الشراء',
    removeFromCart: 'إزالة من السلّة',
    addToCart: 'أضف إلى السلّة',
    buyNow: 'اشترِ الآن',
    cartFull: 'السلّة ممتلئة — {count} دورة كحد أقصى',
  },
};

export function fillTemplate(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''));
}
