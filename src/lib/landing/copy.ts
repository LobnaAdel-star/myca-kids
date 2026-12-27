import type { LandingPageKind } from '../cms/types';
import type { Locale } from '../i18n/locale';
import type { LeadAcknowledgement, OpenEnrolmentAnswerField, RegistrationFailure, RegistrationField, StandardChoiceField } from './registration';
import type { LandingFactKey } from './resolve';
import type { LandingTextKey, LandingTexts } from './texts';

export type LandingNavKey = 'overview' | 'curriculum' | 'benefits' | 'plan' | 'lab' | 'faq';

export interface LandingCopy {
  numberLocale: string;
  bootcampsLabel: string;
  logoLabel: string;
  nav: Record<LandingNavKey, string>;
  sectionsNavLabel: string;
  openMenu: string;
  closeMenu: string;
  menuDescription: string;
  register: string;
  fitCta: string;
  reserve: string;
  learningEyebrow: string;
  offer: { methods: string; installments: string };
  factsLabel: string;
  pending: string;
  heroVisualLabel: string;
  modulesFact: string;
  facts: Record<LandingFactKey, string>;
  factSeparators: { range: string; time: string; list: string };
  watchIntro: string;
  watchVideo: string;
  videoLoading: string;
  videoUnavailable: string;
  sound: { unmute: string; mute: string; failed: string };
  keyTopics: string;
  curriculumHint: string;
  benefitsBadge: string;
  benefitsImageCaption: string;
  faqHelp: { eyebrow: string; title: string; body: string; link: string };
  diagramCaption: string;
  diagramDisclaimer: string;
  diagramNote: string;
  servicePath: { title: string; subtitle: string; note: string; steps: Array<{ label: string; detail: string }> };
  plan: PlanCopy;
  curriculum: CurriculumCopy;
  lab: LabCopy;
  labUi: LabUiCopy;
  learningOutcome: string;
  prerequisites: string;
  bootcampSummary: string;
  documentView: string;
  documentDownload: string;
  placeholder: { video: string; document: string; plan: string };
  detailsPdf: { closing: string; curriculum: string; fileKind: string };
  sizeUnits: { kb: string; mb: string };
  pageLinks: string;
  legalLinks: string;
  copyright: (year: number) => string;
  legal: Array<{ href: string; label: string }> | null;
  registration: RegistrationCopy;
  registrationForm: RegistrationFormCopy;
}

export interface PlanCopy {
  phasesLabel: string;
  previousPhase: string;
  nextPhase: string;
  weeksLabel: string;
  week: (number: number) => string;
  lectures: string;
  previousWeek: string;
  nextWeek: string;
  topics: string;
  skill: string;
}

export interface CurriculumCopy {
  modulesLabel: string;
  previousModule: string;
  nextModule: string;
  learn: string;
  skill: string;
  specialised: string;
  connected: string;
  labPreview: string;
  viewDetails: string;
  viewPlan: string;
}

export interface LabCopy {
  scenarioHeading: string;
  featuresLabel: string;
  showroomFeaturesLabel: string;
}

export interface LabUiCopy {
  browserTitle: string;
  hotspotsLabel: string;
  closeHint: string;
  openPreview: string;
  toolsTitle: string;
  scrollHint: string;
}

export interface RegistrationCopy {
  loading: string;
  lookupFailed: string;
  accountFailed: string;
  retry: string;
  enrolTitle: string;
  checkoutInArabic: string | null;
  continueRegistration: string;
}

export interface RegistrationFormCopy {
  title: string;
  subtitle: string;
  trust: [string, string, string];
  labels: Record<RegistrationField, string>;
  optionalTag: string;
  placeholders: Record<Exclude<RegistrationField, 'privacy_consent'>, string>;
  hints: Record<Exclude<RegistrationField, 'privacy_consent'>, string>;
  errors: Record<RegistrationField, string>;
  privacyLink: string;
  privacyNotice: string | null;
  marketingConsent: string;
  submit: string;
  working: string;
  footnote: string;
  haveAccount: string;
  signIn: string;
  signedInAs: string;
  closedTitle: string;
  options: Record<StandardChoiceField, { value: string; label: string }[]>;
  qualifications: Record<string, string>;
  startDateSuffix: string;
  questionChoices: Record<OpenEnrolmentAnswerField, Record<string, string>>;
  failureTitle: string;
  failures: Record<RegistrationFailure, string>;
  formLoading: string;
  retryForm: string;
  success: { title: string; body: string; pendingTitle: string; pendingBody: string; view: string };
  saved: { title: string; body: string; retry: string };
  resume: { title: string; body: string; action: string };
  ack: Record<LeadAcknowledgement, { title: string; body: string }>;
  openEnrolment: OpenEnrolmentCopy;
}

export type OpenEnrolmentCopy = Pick<RegistrationFormCopy, 'title' | 'subtitle' | 'trust' | 'privacyNotice' | 'submit' | 'footnote' | 'success' | 'ack'> & {
  fullName: { label: string; placeholder: string; error: string };
  priorExperience: (topic: string) => string;
};

const ar: LandingCopy = {
  numberLocale: 'ar-EG-u-nu-latn',
  bootcampsLabel: 'المعسكرات',
  logoLabel: 'أكاديمية My Communication — الصفحة الرئيسية',
  nav: { overview: 'الرئيسية', curriculum: 'محتوى المعسكر', benefits: 'عن المعسكر', plan: 'المسار التدريبي', lab: 'Virtual Lab', faq: 'الأسئلة الشائعة' },
  sectionsNavLabel: 'أقسام الصفحة',
  openMenu: 'فتح قائمة الأقسام',
  closeMenu: 'إغلاق القائمة',
  menuDescription: 'انتقل إلى قسم من أقسام الصفحة',
  register: 'سجّل الآن',
  fitCta: 'هل هيناسبك المعسكر؟',
  reserve: 'احجز مكانك الآن',
  learningEyebrow: 'ماذا ستتعلم في المعسكر؟',
  offer: { methods: 'وسائل الدفع المتاحة', installments: 'خيارات التقسيط المقترحة' },
  factsLabel: 'بيانات المعسكر',
  pending: 'بانتظار التأكيد',
  heroVisualLabel: 'مهندس اتصالات بجوار برج اتصالات',
  modulesFact: 'محاور المعسكر',
  facts: { duration: 'المدة', date: 'التاريخ', time: 'الوقت', deadline: 'آخر موعد للتسجيل', location: 'المكان' },
  factSeparators: { range: ' إلى ', time: ' – ', list: '، ' },
  watchIntro: 'شاهد نظرة على المعسكر',
  watchVideo: 'شاهد الفيديو',
  videoLoading: 'جارٍ تحميل الفيديو…',
  videoUnavailable: 'الفيديو غير متاح حاليًا',
  sound: { unmute: 'تشغيل الصوت', mute: 'كتم الصوت', failed: 'تعذّر تشغيل الصوت' },
  keyTopics: 'الموضوعات الرئيسية',
  curriculumHint: 'اختر محورًا لعرض الموضوعات ومخرج التعلّم والرسم التوضيحي.',
  benefitsBadge: 'ماذا ستحقق لك المشاركة؟',
  benefitsImageCaption: 'مفاهيم هندسية من واقع الاتصالات',
  faqHelp: { eyebrow: 'مركز المساعدة', title: 'لسه عندك استفسار؟', body: 'تواصل مع فريق الأكاديمية لمعرفة التفاصيل.', link: 'تواصل مع فريق الأكاديمية' },
  diagramCaption: 'تصوّر هندسي مبسّط',
  diagramDisclaimer: 'رسم مفاهيمي للتوضيح، وليس مخطط تنفيذ.',
  diagramNote: 'رسم مفاهيمي يساعدك على استيعاب العلاقات بين مكوّنات الشبكة.',
  servicePath: {
    title: 'من الإشارة إلى الخدمة',
    subtitle: 'بنية اتصالات مبسطة — رسم مفاهيمي',
    note: 'مسار بيانات تصوري يربط الأجهزة بالنفاذ والنقل والنواة والخدمات.',
    steps: [
      { label: 'أجهزة المستخدم', detail: 'UE / Connected devices' },
      { label: 'شبكة النفاذ الراديوي', detail: 'gNB / Radio access' },
      { label: 'النقل عبر الألياف', detail: 'Optical transport' },
      { label: 'نواة الجيل الخامس', detail: '5G Core' },
      { label: 'شبكة البيانات', detail: 'Data network' },
    ],
  },
  plan: {
    phasesLabel: 'مراحل التدريب',
    previousPhase: 'المحور السابق',
    nextPhase: 'المحور التالي',
    weeksLabel: 'أسابيع التدريب',
    week: (number) => `الأسبوع ${number}`,
    previousWeek: 'الأسبوع السابق',
    nextWeek: 'الأسبوع التالي',
    topics: 'أهم الموضوعات',
    skill: 'المهارة المكتسبة',
    lectures: 'محاضرات الأسبوع',
  },
  curriculum: {
    modulesLabel: 'محاور المعسكر',
    previousModule: 'المحور السابق',
    nextModule: 'المحور التالي',
    learn: 'ماذا ستتعلم؟',
    skill: 'المهارة المستهدفة',
    specialised: 'محاور متخصصة في هندسة الاتصالات',
    connected: 'مسار تعلّم مترابط',
    labPreview: 'معاينة المعمل الافتراضي',
    viewDetails: 'عرض تفاصيل المعسكر',
    viewPlan: 'استعرض خطة التدريب',
  },
  lab: { scenarioHeading: 'سيناريو متاح للمعاينة', featuresLabel: 'ما يتيحه المعمل الافتراضي', showroomFeaturesLabel: 'ما تتيحه تجربة الواقع الافتراضي' },
  labUi: {
    browserTitle: 'MCA · Virtual Lab',
    hotspotsLabel: 'جولة في واجهة المعمل',
    closeHint: 'إغلاق',
    openPreview: 'افتح المعاينة',
    toolsTitle: 'أدوات المعمل الافتراضي',
    scrollHint: 'حرّك المعاينة أفقيًا ورأسيًا لقراءة التفاصيل.',
  },
  learningOutcome: 'مخرج التعلم:',
  prerequisites: 'المتطلبات',
  bootcampSummary: 'ملخص المعسكر',
  documentView: 'عرض',
  documentDownload: 'تنزيل',
  placeholder: {
    video: 'سيُضاف الفيديو التعريفي للمعسكر هنا قريبًا.',
    document: 'سيتوفر ملف تفاصيل المعسكر للتحميل هنا قريبًا.',
    plan: 'سيُعلن الجدول الأسبوعي التفصيلي للتدريب هنا قريبًا.',
  },
  detailsPdf: { closing: 'تنزيل تفاصيل المعسكر', curriculum: 'تحميل محاور المعسكر (PDF)', fileKind: 'ملف PDF' },
  sizeUnits: { kb: 'كيلوبايت', mb: 'ميجابايت' },
  pageLinks: 'روابط الصفحة',
  legalLinks: 'الروابط القانونية',
  copyright: (year) => `© ${year} My Communication Academy`,
  legal: null,
  registration: {
    loading: 'جارٍ التحميل',
    lookupFailed: 'تعذّر تحميل بيانات التسجيل',
    accountFailed: 'تعذّر التحقق من حسابك',
    retry: 'إعادة المحاولة',
    enrolTitle: 'التسجيل المباشر متاح',
    checkoutInArabic: null,
    continueRegistration: 'متابعة التسجيل',
  },
  registrationForm: {
    title: 'احجز مكانك في المعسكر',
    subtitle: 'شارك بياناتك لمراجعة طلب التسجيل والتواصل معك.',
    trust: ['مراجعة طلبك', 'التواصل معك', 'موافقة واضحة'],
    optionalTag: 'اختياري',
    labels: {
      full_name: 'الاسم بالكامل',
      email: 'البريد الإلكتروني',
      phone: 'رقم الجوال',
      country: 'الدولة',
      experience_level: 'المستوى الدراسي أو المهني',
      contact_method: 'طريقة التواصل المفضلة',
      qualification: 'المؤهل',
      study_major: 'التخصص الجامعي',
      prior_experience: 'عندك خبرة مسبقة بهذا الموضوع؟',
      goal: 'لماذا تريد أخذ المعسكر؟',
      start_date: 'الموعد المفضل',
      privacy_consent: 'أوافق على معالجة بياناتي لغرض متابعة الطلب وفق سياسة الخصوصية.',
    },
    placeholders: {
      full_name: 'اكتب اسمك بالكامل',
      email: 'name@example.com',
      phone: 'رقم الهاتف',
      country: 'اختر الدولة',
      experience_level: 'اختر المستوى',
      contact_method: 'اختر وسيلة التواصل',
      qualification: 'اختر المؤهل',
      study_major: 'اختر التخصص',
      prior_experience: 'اختر الإجابة',
      goal: 'اختر السبب',
      start_date: 'اختر موعد البداية',
    },
    hints: {
      full_name: 'كما يظهر في بياناتك الرسمية.',
      email: 'سنستخدمه لمتابعة طلبك.',
      phone: 'اختر رمز دولتك ثم اكتب الرقم.',
      country: 'اختر بلد التواصل.',
      experience_level: 'لمساعدتنا في توجيهك.',
      contact_method: 'اختر وسيلة التواصل الأنسب لك.',
      qualification: 'اختر مؤهلك الدراسي الحالي.',
      study_major: 'اختر تخصصك الجامعي.',
      prior_experience: 'يساعدنا في توجيهك للمستوى المناسب.',
      goal: 'اختر السبب الأقرب لهدفك.',
      start_date: 'اختر موعدًا واحدًا لبداية المعسكر.',
    },
    errors: {
      full_name: 'الاسم الكامل مطلوب.',
      email: 'أدخل بريدًا إلكترونيًا صحيحًا.',
      phone: 'أدخل رقم جوال صحيحًا مع رمز الدولة.',
      country: 'اختر الدولة.',
      experience_level: 'اختر المستوى الدراسي أو المهني.',
      contact_method: 'اختر طريقة التواصل.',
      qualification: 'اختر المؤهل.',
      study_major: 'اختر التخصص الجامعي.',
      prior_experience: 'أجب عن سؤال الخبرة السابقة.',
      goal: 'اختر سببك للتسجيل.',
      start_date: 'اختر موعد البداية.',
      privacy_consent: 'الموافقة على معالجة البيانات مطلوبة.',
    },
    privacyLink: 'سياسة الخصوصية',
    privacyNotice: null,
    marketingConsent: 'أود استلام أخبار وعروض الأكاديمية (اختياري).',
    submit: 'سجّل الآن',
    working: 'جارٍ التسجيل…',
    footnote: 'لا يُؤكَّد مقعدك قبل اعتماد التسجيل أو إتمام الدفع، وستظهر لك حالة طلبك بوضوح.',
    haveAccount: 'لديك حساب؟',
    signIn: 'سجّل الدخول',
    signedInAs: 'أنت مسجّل الدخول بحسابك. يمكنك تعديل الاسم ورقم الجوال لهذا التسجيل، والبريد الإلكتروني هو بريد حسابك.',
    closedTitle: 'التسجيل غير متاح حاليًا',
    options: {
      country: [
        { value: 'sudan', label: 'السودان' },
        { value: 'egypt', label: 'مصر' },
        { value: 'libya', label: 'ليبيا' },
        { value: 'saudi_arabia', label: 'المملكة العربية السعودية' },
        { value: 'jordan', label: 'الأردن' },
        { value: 'iraq', label: 'العراق' },
        { value: 'other', label: 'أخرى' },
      ],
      experience_level: [
        { value: 'student', label: 'طالب' },
        { value: 'recent_graduate', label: 'خريج حديث' },
        { value: 'engineering_graduate', label: 'خريج هندسة' },
        { value: 'junior_engineer', label: 'مهندس اتصالات مبتدئ' },
        { value: 'network_engineer', label: 'مهندس شبكات' },
        { value: 'other', label: 'أخرى' },
      ],
      contact_method: [
        { value: 'phone', label: 'جوال' },
        { value: 'email', label: 'بريد إلكتروني' },
      ],
    },
    qualifications: {
      student: 'طالب',
      diploma: 'دبلوم',
      bachelor: 'بكالوريوس',
      master: 'ماجستير',
      doctorate: 'دكتوراه',
      other: 'أخرى',
    },
    startDateSuffix: 'البداية',
    questionChoices: {
      study_major: {
        telecommunications: 'هندسة اتصالات',
        computing: 'حاسبات ومعلومات',
        electrical: 'هندسة كهرباء',
        science: 'علوم',
        commerce: 'تجارة',
        other: 'أخرى',
      },
      prior_experience: {
        weak: 'خبرة ضعيفة',
        basics: 'أساسيات فقط',
        intermediate: 'خبرة متوسطة',
        advanced: 'خبرة متقدمة',
      },
      goal: {
        job: 'للحصول على فرصة عمل',
        promotion: 'للترقي في وظيفتي',
        university: 'للمساعدة في دراستي الجامعية',
        other: 'سبب آخر',
      },
    },
    failureTitle: 'تعذّر إكمال التسجيل',
    failures: {
      already_registered: 'أنت مسجّل بالفعل في هذا المعسكر.',
      unavailable: 'التسجيل في هذا المعسكر غير متاح حاليًا أو اكتمل العدد.',
      phone_required: 'رقم الجوال مطلوب قبل الدفع.',
      invalid_phone: 'لم يُقبل رقم الجوال. تحقّق منه وأعد المحاولة.',
      invalid_details: 'لم تُقبل بعض البيانات. تحقّق منها وأعد المحاولة.',
      rate_limited: 'محاولات كثيرة. انتظر قليلًا ثم أعد المحاولة.',
      session_ended: 'انتهت جلستك. سجّل الدخول ثم أعد المحاولة.',
      spam_blocked: 'تعذّر قبول الطلب لأسباب أمنية. أعد المحاولة بعد قليل.',
      token_expired: 'انتهت صلاحية النموذج. أعد تحميل الصفحة ثم أرسل طلبك مرة أخرى.',
      verification_required: 'أكمل التحقق الأمني ثم أرسل طلبك.',
      form_unavailable: 'نموذج التسجيل غير متاح حاليًا.',
      cart_full: 'سلّتك ممتلئة. أزل عنصرًا منها ثم أعد المحاولة.',
      network: 'تعذّر الوصول إلى الخادم. تحقّق من اتصالك وأعد المحاولة.',
      generic: 'تعذّر إكمال التسجيل. أعد المحاولة بعد قليل.',
    },
    formLoading: 'جارٍ تجهيز نموذج التسجيل',
    retryForm: 'إعادة تحميل النموذج',
    success: {
      title: 'تم تسجيلك بنجاح',
      body: 'تم تأكيد تسجيلك في هذا المعسكر.',
      pendingTitle: 'تم استلام تسجيلك',
      pendingBody: 'تسجيلك بانتظار تأكيد المقعد، ويمكنك متابعة حالته من حسابك.',
      view: 'عرض معسكراتي',
    },
    saved: {
      title: 'تم استلام طلب تسجيلك',
      body: 'تعذّرت إضافة المعسكر إلى السلّة. تابع إلى الدفع دون إعادة إرسال بياناتك.',
      retry: 'متابعة الدفع',
    },
    resume: {
      title: 'طلب تسجيلك مستلم',
      body: 'أصبحت مسجّل الدخول. أكمل تسجيلك في المعسكر بنقرة واحدة.',
      action: 'إكمال التسجيل',
    },
    ack: {
      received: { title: 'تم استلام طلب تسجيلك', body: 'أكمل الخطوات التالية لإتمام الدفع وتأكيد مقعدك.' },
      already_received: { title: 'طلب تسجيلك مستلم من قبل', body: 'لدينا طلبك لهذا المعسكر. أكمل الخطوات التالية لإتمام الدفع وتأكيد مقعدك.' },
    },
    openEnrolment: {
      title: 'التسجيل — أونلاين',
      subtitle: 'املأ بياناتك واختر موعد البداية، ثم ادفع بأمان لتأكيد مقعدك، وبعدها يتواصل معك فريق الأكاديمية.',
      trust: ['سجّل بياناتك', 'ادفع بأمان', 'نتواصل معك'],
      fullName: { label: 'الاسم الثلاثي', placeholder: 'اكتب اسمك الثلاثي', error: 'الاسم الثلاثي مطلوب.' },
      priorExperience: () => 'ما مستوى خبرتك السابقة في هذا المجال؟',
      privacyNotice: null,
      submit: 'إرسال التسجيل',
      footnote: 'يمكنك متابعة حالة طلبك في أي وقت من حسابك.',
      success: {
        title: 'تم تسجيلك بنجاح',
        body: 'تم تأكيد اشتراكك في هذا المعسكر.',
        pendingTitle: 'تم استلام تسجيلك',
        pendingBody: 'جارٍ تأكيد اشتراكك، ويمكنك متابعة حالته من حسابك.',
        view: 'عرض معسكراتي',
      },
      ack: {
        received: { title: 'تم استلام طلب تسجيلك', body: 'أكمل الخطوات التالية لإتمام الدفع وتأكيد اشتراكك.' },
        already_received: { title: 'طلب تسجيلك مستلم من قبل', body: 'لدينا طلبك لهذا المعسكر. أكمل الخطوات التالية لإتمام الدفع وتأكيد اشتراكك.' },
      },
    },
  },
};

const en: LandingCopy = {
  numberLocale: 'en-US',
  bootcampsLabel: 'Bootcamps',
  logoLabel: 'My Communication Academy — home page',
  nav: { overview: 'Home', curriculum: 'Curriculum', benefits: 'About', plan: 'Training path', lab: 'Virtual Lab', faq: 'FAQ' },
  sectionsNavLabel: 'Page sections',
  openMenu: 'Open the sections menu',
  closeMenu: 'Close menu',
  menuDescription: 'Jump to a section of this page',
  register: 'Register now',
  fitCta: 'Is this bootcamp for you?',
  reserve: 'Reserve your seat',
  learningEyebrow: 'What will you learn?',
  offer: { methods: 'Accepted payment methods', installments: 'Suggested instalment options' },
  factsLabel: 'Bootcamp details',
  pending: 'To be confirmed',
  heroVisualLabel: 'A telecom engineer next to a telecom tower',
  modulesFact: 'Bootcamp modules',
  facts: { duration: 'Duration', date: 'Dates', time: 'Time', deadline: 'Registration deadline', location: 'Location' },
  factSeparators: { range: ' to ', time: ' – ', list: ', ' },
  watchIntro: 'Watch the introduction',
  watchVideo: 'Watch the video',
  videoLoading: 'Loading the video…',
  videoUnavailable: 'The video is not available right now',
  sound: { unmute: 'Turn sound on', mute: 'Mute', failed: 'The sound could not be turned on' },
  keyTopics: 'Key topics',
  curriculumHint: 'Select a module to view its topics, learning outcome and conceptual illustration.',
  benefitsBadge: 'What you will gain',
  benefitsImageCaption: 'Engineering concepts from real telecom work',
  faqHelp: { eyebrow: 'Help centre', title: 'Still have questions?', body: 'Talk to the academy team for details.', link: 'Contact the academy team' },
  diagramCaption: 'A simplified engineering view',
  diagramDisclaimer: 'Conceptual illustration, not an implementation plan.',
  diagramNote: 'A conceptual illustration to help connect the network elements.',
  servicePath: {
    title: 'From signal to service',
    subtitle: 'A simplified telecom architecture — conceptual diagram',
    note: 'Conceptual data path: device → access → transport → core → services.',
    steps: [
      { label: 'User devices', detail: 'UE / Connected devices' },
      { label: 'Radio access', detail: 'gNB / RAN' },
      { label: 'Fiber transport', detail: 'Optical transport' },
      { label: '5G core', detail: 'Control & user plane' },
      { label: 'Data network', detail: 'Applications & services' },
    ],
  },
  plan: {
    phasesLabel: 'Training phases',
    previousPhase: 'Previous phase',
    nextPhase: 'Next phase',
    weeksLabel: 'Training weeks',
    week: (number) => `Week ${number}`,
    previousWeek: 'Previous week',
    nextWeek: 'Next week',
    topics: 'Key topics',
    skill: 'Skill gained',
    lectures: 'Lectures this week',
  },
  curriculum: {
    modulesLabel: 'Bootcamp modules',
    previousModule: 'Previous module',
    nextModule: 'Next module',
    learn: 'What will you learn?',
    skill: 'Target skill',
    specialised: 'Modules specialised in telecom engineering',
    connected: 'A connected learning path',
    labPreview: 'Virtual lab preview',
    viewDetails: 'View bootcamp details',
    viewPlan: 'Explore the training plan',
  },
  lab: { scenarioHeading: 'A scenario available to preview', featuresLabel: 'What the virtual lab offers', showroomFeaturesLabel: 'What the virtual reality experience offers' },
  labUi: {
    browserTitle: 'MCA · Virtual Lab',
    hotspotsLabel: 'Tour the lab workspace',
    closeHint: 'Close',
    openPreview: 'Open the preview',
    toolsTitle: 'Virtual Lab tools',
    scrollHint: 'Scroll the preview horizontally and vertically to read the details.',
  },
  learningOutcome: 'Outcome:',
  prerequisites: 'Prerequisites',
  bootcampSummary: 'Bootcamp summary',
  documentView: 'View',
  documentDownload: 'Download',
  placeholder: {
    video: 'The bootcamp introduction video will be added here soon.',
    document: 'The bootcamp details file will be available to download here soon.',
    plan: 'The detailed weekly training schedule will be announced here soon.',
  },
  detailsPdf: { closing: 'Download bootcamp details', curriculum: 'Download the curriculum (PDF)', fileKind: 'PDF file' },
  sizeUnits: { kb: 'KB', mb: 'MB' },
  pageLinks: 'Page links',
  legalLinks: 'Legal links',
  copyright: (year) => `© ${year} My Communication Academy`,
  legal: [
    { href: '/terms', label: 'Terms & conditions' },
    { href: '/privacy', label: 'Privacy policy' },
  ],
  registration: {
    loading: 'Loading',
    lookupFailed: 'Registration details could not be loaded',
    accountFailed: 'Your account could not be checked',
    retry: 'Try again',
    enrolTitle: 'Direct registration is open',
    checkoutInArabic: 'Account creation, cart and payment are currently available in Arabic only.',
    continueRegistration: 'Continue to registration',
  },
  registrationForm: {
    title: 'Reserve your place',
    subtitle: 'Share your details so we can review your registration and contact you.',
    trust: ['Your request is reviewed', 'We contact you', 'Clear consent'],
    optionalTag: 'optional',
    labels: {
      full_name: 'Full name',
      email: 'Email address',
      phone: 'Phone number',
      country: 'Country',
      experience_level: 'Education / experience',
      contact_method: 'Preferred contact method',
      qualification: 'Qualification',
      study_major: 'University major',
      prior_experience: 'Do you have prior experience with this topic?',
      goal: 'Why do you want to take this bootcamp?',
      start_date: 'Preferred start date',
      privacy_consent: 'I consent to the processing of my data to follow up my request under the privacy policy.',
    },
    placeholders: {
      full_name: 'Your full name',
      email: 'name@example.com',
      phone: 'Phone number',
      country: 'Select country',
      experience_level: 'Select your level',
      contact_method: 'Select contact method',
      qualification: 'Select qualification',
      study_major: 'Select your major',
      prior_experience: 'Select an answer',
      goal: 'Select a reason',
      start_date: 'Select a start date',
    },
    hints: {
      full_name: 'As it should appear on official records.',
      email: 'We use it to follow up your request.',
      phone: 'Pick your country code, then type the number.',
      country: 'Pick the country you can be reached in.',
      experience_level: 'Helps us guide you.',
      contact_method: 'Pick what suits you.',
      qualification: 'Your current academic qualification.',
      study_major: 'Pick your university major.',
      prior_experience: 'Helps us recommend the right level.',
      goal: 'Pick the reason closest to your goal.',
      start_date: 'Pick one start date for the bootcamp.',
    },
    errors: {
      full_name: 'Full name is required.',
      email: 'Enter a valid email.',
      phone: 'Enter a valid phone with country code.',
      country: 'Select country.',
      experience_level: 'Select experience level.',
      contact_method: 'Select contact method.',
      qualification: 'Select your qualification.',
      study_major: 'Select your university major.',
      prior_experience: 'Answer the prior experience question.',
      goal: 'Select your reason for registering.',
      start_date: 'Select a start date.',
      privacy_consent: 'Privacy consent is required.',
    },
    privacyLink: 'Privacy policy',
    privacyNotice: null,
    marketingConsent: 'I would like academy news and offers (optional).',
    submit: 'Register now',
    working: 'Registering…',
    footnote: 'Your seat is not confirmed until registration is approved or payment completes. You will always see the status of your request.',
    haveAccount: 'Already have an account?',
    signIn: 'Sign in',
    signedInAs: 'You are signed in. You can change the name and phone for this registration; the email is your account email.',
    closedTitle: 'Registration is not available',
    options: {
      country: [
        { value: 'sudan', label: 'Sudan' },
        { value: 'egypt', label: 'Egypt' },
        { value: 'libya', label: 'Libya' },
        { value: 'saudi_arabia', label: 'Saudi Arabia' },
        { value: 'jordan', label: 'Jordan' },
        { value: 'iraq', label: 'Iraq' },
        { value: 'other', label: 'Other' },
      ],
      experience_level: [
        { value: 'student', label: 'Student' },
        { value: 'recent_graduate', label: 'Recent graduate' },
        { value: 'engineering_graduate', label: 'Engineering graduate' },
        { value: 'junior_engineer', label: 'Junior telecom engineer' },
        { value: 'network_engineer', label: 'Network engineer' },
        { value: 'other', label: 'Other' },
      ],
      contact_method: [
        { value: 'phone', label: 'Phone' },
        { value: 'email', label: 'Email' },
      ],
    },
    qualifications: {
      student: 'Student',
      diploma: 'Diploma',
      bachelor: 'Bachelor’s degree',
      master: 'Master’s degree',
      doctorate: 'Doctorate',
      other: 'Other',
    },
    startDateSuffix: 'Start',
    questionChoices: {
      study_major: {
        telecommunications: 'Telecommunications engineering',
        computing: 'Computing and IT',
        electrical: 'Electrical engineering',
        science: 'Science',
        commerce: 'Commerce',
        other: 'Other',
      },
      prior_experience: {
        weak: 'Weak experience',
        basics: 'Basics only',
        intermediate: 'Intermediate experience',
        advanced: 'Advanced experience',
      },
      goal: {
        job: 'To get a job opportunity',
        promotion: 'To advance in my job',
        university: 'To support my university studies',
        other: 'Another reason',
      },
    },
    failureTitle: 'Registration could not be completed',
    failures: {
      already_registered: 'You are already registered for this bootcamp.',
      unavailable: 'Registration for this bootcamp is not available right now.',
      phone_required: 'A phone number is required before payment.',
      invalid_phone: 'The phone number was not accepted. Check it and try again.',
      invalid_details: 'Some details were not accepted. Check them and try again.',
      rate_limited: 'Too many attempts. Wait a moment, then try again.',
      session_ended: 'Your session ended. Sign in and try again.',
      spam_blocked: 'Your request could not be accepted for security reasons. Try again shortly.',
      token_expired: 'The form expired. Reload the page and send your request again.',
      verification_required: 'Complete the security check, then send your request.',
      form_unavailable: 'The registration form is not available right now.',
      cart_full: 'Your cart is full. Remove an item, then try again.',
      network: 'Could not reach the server. Check your connection and try again.',
      generic: 'Registration could not be completed. Please try again shortly.',
    },
    formLoading: 'Preparing the registration form',
    retryForm: 'Reload the form',
    success: {
      title: 'You are registered',
      body: 'Your registration for this bootcamp is confirmed.',
      pendingTitle: 'Registration received',
      pendingBody: 'Your registration is waiting for seat confirmation. You can follow its status from your account.',
      view: 'View my bootcamps',
    },
    saved: {
      title: 'Your registration request was received',
      body: 'The bootcamp could not be added to your cart. Continue to payment without sending your details again.',
      retry: 'Continue to payment',
    },
    resume: {
      title: 'Your registration request was received',
      body: 'You are now signed in. Complete your bootcamp registration in one click.',
      action: 'Complete registration',
    },
    ack: {
      received: { title: 'Your registration request was received', body: 'Complete the next steps to pay and confirm your seat.' },
      already_received: { title: 'We already have your registration request', body: 'Your request for this bootcamp is on file. Complete the next steps to pay and confirm your seat.' },
    },
    openEnrolment: {
      title: 'Registration — Online',
      subtitle: 'Enter your details and pick a start date, then complete payment to confirm your enrolment.',
      trust: ['Enter your details', 'Pick your start date', 'Pay securely'],
      fullName: { label: 'Full name (three parts)', placeholder: 'Your full three-part name', error: 'Your full name is required.' },
      priorExperience: () => 'What is your experience level in this field?',
      privacyNotice: null,
      submit: 'Submit registration',
      footnote: 'You can follow the status of your request from your account at any time.',
      success: {
        title: 'You are registered',
        body: 'Your enrolment in this bootcamp is confirmed.',
        pendingTitle: 'Registration received',
        pendingBody: 'Your enrolment is being confirmed. You can follow its status from your account.',
        view: 'View my bootcamps',
      },
      ack: {
        received: { title: 'Your registration request was received', body: 'Complete the next steps to pay and confirm your enrolment.' },
        already_received: { title: 'We already have your registration request', body: 'Your request for this bootcamp is on file. Complete the next steps to pay and confirm your enrolment.' },
      },
    },
  },
};

type TextTarget = (copy: LandingCopy, value: string) => LandingCopy;

const TEXT_TARGETS: Record<LandingTextKey, TextTarget> = {
  navOverview: (copy, value) => ({ ...copy, nav: { ...copy.nav, overview: value } }),
  navBenefits: (copy, value) => ({ ...copy, nav: { ...copy.nav, benefits: value } }),
  navCurriculum: (copy, value) => ({ ...copy, nav: { ...copy.nav, curriculum: value } }),
  navPlan: (copy, value) => ({ ...copy, nav: { ...copy.nav, plan: value } }),
  navLab: (copy, value) => ({ ...copy, nav: { ...copy.nav, lab: value } }),
  navFaq: (copy, value) => ({ ...copy, nav: { ...copy.nav, faq: value } }),
  register: (copy, value) => ({ ...copy, register: value }),
  reserve: (copy, value) => ({ ...copy, reserve: value }),
  modulesFact: (copy, value) => ({ ...copy, modulesFact: value }),
  watchIntro: (copy, value) => ({ ...copy, watchIntro: value }),
  videoPending: (copy, value) => ({ ...copy, placeholder: { ...copy.placeholder, video: value } }),
  learningEyebrow: (copy, value) => ({ ...copy, learningEyebrow: value }),
  benefitsBadge: (copy, value) => ({ ...copy, benefitsBadge: value }),
  curriculumLearn: (copy, value) => ({ ...copy, curriculum: { ...copy.curriculum, learn: value } }),
  curriculumSkill: (copy, value) => ({ ...copy, curriculum: { ...copy.curriculum, skill: value } }),
  curriculumFocus: (copy, value) => ({ ...copy, curriculum: { ...copy.curriculum, specialised: value } }),
  curriculumConnected: (copy, value) => ({ ...copy, curriculum: { ...copy.curriculum, connected: value } }),
  curriculumLabPreview: (copy, value) => ({ ...copy, curriculum: { ...copy.curriculum, labPreview: value } }),
  curriculumViewPlan: (copy, value) => ({ ...copy, curriculum: { ...copy.curriculum, viewPlan: value } }),
  planTopics: (copy, value) => ({ ...copy, plan: { ...copy.plan, topics: value } }),
  planSkill: (copy, value) => ({ ...copy, plan: { ...copy.plan, skill: value } }),
  planLectures: (copy, value) => ({ ...copy, plan: { ...copy.plan, lectures: value } }),
  labBrowserTitle: (copy, value) => ({ ...copy, labUi: { ...copy.labUi, browserTitle: value } }),
  labToolsTitle: (copy, value) => ({ ...copy, labUi: { ...copy.labUi, toolsTitle: value } }),
  labOpenPreview: (copy, value) => ({ ...copy, labUi: { ...copy.labUi, openPreview: value } }),
  offerMethods: (copy, value) => ({ ...copy, offer: { ...copy.offer, methods: value } }),
  offerInstallments: (copy, value) => ({ ...copy, offer: { ...copy.offer, installments: value } }),
  registrationTitle: (copy, value) => ({ ...copy, registrationForm: { ...copy.registrationForm, title: value, openEnrolment: { ...copy.registrationForm.openEnrolment, title: value } } }),
  registrationSubtitle: (copy, value) => ({ ...copy, registrationForm: { ...copy.registrationForm, subtitle: value, openEnrolment: { ...copy.registrationForm.openEnrolment, subtitle: value } } }),
  faqHelpEyebrow: (copy, value) => ({ ...copy, faqHelp: { ...copy.faqHelp, eyebrow: value } }),
  faqHelpTitle: (copy, value) => ({ ...copy, faqHelp: { ...copy.faqHelp, title: value } }),
  faqHelpBody: (copy, value) => ({ ...copy, faqHelp: { ...copy.faqHelp, body: value } }),
  faqHelpLink: (copy, value) => ({ ...copy, faqHelp: { ...copy.faqHelp, link: value } }),
};

const TEXT_KEYS = Object.keys(TEXT_TARGETS) as LandingTextKey[];

const COPY: Record<Locale, LandingCopy> = { ar, en };

function courseCopy(locale: Locale): LandingCopy {
  const base = COPY[locale];
  const form = base.registrationForm;
  const words = locale === 'ar'
    ? {
        label: 'الدورات',
        facts: 'بيانات الدورة',
        modules: 'محاور الدورة',
        summary: 'ملخص الدورة',
        curriculum: 'محتوى الدورة',
        benefits: 'عن الدورة',
        watch: 'شاهد نظرة على الدورة',
        learn: 'ماذا ستتعلم في الدورة؟',
        details: 'عرض تفاصيل الدورة',
        closing: 'تنزيل تفاصيل الدورة',
        pdf: 'تحميل محاور الدورة (PDF)',
        video: 'سيُضاف الفيديو التعريفي للدورة هنا قريبًا.',
        document: 'سيتوفر ملف تفاصيل الدورة للتحميل هنا قريبًا.',
        form: 'سجّل في الدورة',
        goal: 'لماذا تريد أخذ الدورة؟',
        fit: 'هل هيناسبك الدورة؟',
        already: 'أنت مسجّل بالفعل في هذه الدورة.',
        unavailable: 'التسجيل في هذه الدورة غير متاح حاليًا.',
        success: 'تم تأكيد تسجيلك في هذه الدورة.',
        view: 'عرض دوراتي',
        saved: 'تعذّرت إضافة الدورة إلى السلّة. تابع إلى الدفع دون إعادة إرسال بياناتك.',
        resume: 'أصبحت مسجّل الدخول. أكمل تسجيلك في الدورة بنقرة واحدة.',
        ack: 'لدينا طلبك لهذه الدورة. أكمل الخطوات التالية لإتمام الدفع وتأكيد تسجيلك.',
      }
    : {
        label: 'Courses',
        facts: 'Course details',
        modules: 'Course modules',
        summary: 'Course summary',
        curriculum: 'Curriculum',
        benefits: 'About the course',
        watch: 'Watch the course introduction',
        learn: 'What will you learn in the course?',
        details: 'View course details',
        closing: 'Download course details',
        pdf: 'Download the curriculum (PDF)',
        video: 'The course introduction video will be added here soon.',
        document: 'The course details file will be available to download here soon.',
        form: 'Register for the course',
        goal: 'Why do you want to take this course?',
        fit: 'Is this course for you?',
        already: 'You are already registered for this course.',
        unavailable: 'Registration for this course is unavailable right now.',
        success: 'Your registration for this course is confirmed.',
        view: 'View my courses',
        saved: 'The course could not be added to your cart. Continue to payment without sending your details again.',
        resume: 'You are now signed in. Complete your course registration in one click.',
        ack: 'Your request for this course is on file. Complete the next steps to pay and confirm your registration.',
      };
  return {
    ...base,
    bootcampsLabel: words.label,
    fitCta: words.fit,
    nav: { ...base.nav, curriculum: words.curriculum, benefits: words.benefits },
    learningEyebrow: words.learn,
    factsLabel: words.facts,
    modulesFact: words.modules,
    watchIntro: words.watch,
    bootcampSummary: words.summary,
    curriculum: { ...base.curriculum, modulesLabel: words.modules, viewDetails: words.details },
    placeholder: { ...base.placeholder, video: words.video, document: words.document },
    detailsPdf: { ...base.detailsPdf, closing: words.closing, curriculum: words.pdf },
    registrationForm: {
      ...form,
      labels: { ...form.labels, goal: words.goal },
      title: words.form,
      failures: { ...form.failures, already_registered: words.already, unavailable: words.unavailable },
      success: { ...form.success, body: words.success, view: words.view },
      saved: { ...form.saved, body: words.saved },
      resume: { ...form.resume, body: words.resume },
      ack: { ...form.ack, already_received: { ...form.ack.already_received, body: words.ack } },
    },
  };
}

const COURSE_COPY = { ar: courseCopy('ar'), en: courseCopy('en') };

export function landingCopy(locale: Locale, texts?: LandingTexts | null, kind: LandingPageKind = 'bootcamp'): LandingCopy {
  const base = kind === 'course' ? COURSE_COPY[locale] : COPY[locale];
  if (!texts) return base;
  return TEXT_KEYS.reduce((copy, key) => {
    const value = texts[key]?.trim();
    return value ? TEXT_TARGETS[key](copy, value) : copy;
  }, base);
}

export function registrationFormCopy(locale: Locale, openEnrolment: boolean, texts?: LandingTexts | null, kind: LandingPageKind = 'bootcamp', topic = ''): RegistrationFormCopy {
  const copy = landingCopy(locale, texts, kind).registrationForm;
  if (!openEnrolment) return copy;
  const { fullName, priorExperience, ...overrides } = copy.openEnrolment;
  return {
    ...copy,
    ...overrides,
    // Courses ask no start date, so their copy does not mention choosing one.
    ...(kind === 'course' && locale === 'ar'
      ? { subtitle: 'املأ بياناتك، ثم ادفع بأمان لتأكيد اشتراكك، وبعدها يتواصل معك فريق الأكاديمية.', trust: ['سجّل بياناتك', 'ادفع بأمان', 'نتواصل معك'] as [string, string, string] }
      : {}),
    labels: { ...copy.labels, full_name: fullName.label, prior_experience: priorExperience(topic) },
    placeholders: { ...copy.placeholders, full_name: fullName.placeholder },
    errors: { ...copy.errors, full_name: fullName.error },
  };
}
