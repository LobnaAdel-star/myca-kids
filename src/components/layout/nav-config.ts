export interface NavLink {
  label: string;
  href: string;
  placeholder?: boolean;
  external?: boolean;
  children?: NavLink[];
  triggerOnly?: boolean;
}

export const PRIMARY_NAV: NavLink[] = [
  { label: 'الرئيسية', href: '/' },
  {
    label: 'الدورات',
    href: '/courses',
    children: [
      { label: 'جميع الدورات', href: '/courses' },
      { label: 'تصنيفات الدورات', href: '/courses' },
      { label: 'المعسكرات', href: '/bootcamps' },
      { label: 'التجربة الافتراضية', href: '/introduction-to-virtual-lab' },
    ],
  },
  {
    label: 'قاعدة المعارف',
    href: '/my-communication-academy-handbook',
    children: [
      { label: 'المقالات', href: '/blog' },
      { label: 'الورشات', href: '/my-communication-academy-workshop' },
      { label: 'الكتيبات', href: '/booklets' },
      { label: 'اسأل لنجيب', href: '/ask-lets-answer' },
    ],
  },
  {
    label: 'الشهادات',
    href: '/certificates',
    children: [
      { label: 'الإعتمادات والشركاء', href: '/certificates' },
      { label: 'أسئلة شائعة عن الشهادات', href: '/common-questions' },
      { label: 'توثيق الشهادات', href: '/certificates-authentication' },
    ],
  },
  {
    label: 'خدماتنا',
    href: '/consultations',
    children: [
      { label: 'مسارك الوظيفي', href: 'https://career1.my-communication.com/', external: true },
      { label: 'استشارات هندسية', href: 'https://my-communication-consulting.com/', external: true },
    ],
  },
  { label: 'موقع التوظيف', href: '/hiring' },
  {
    label: 'عن الأكاديمية',
    href: '/about-my-communication',
    children: [
      { label: 'من نحن', href: '/about-my-communication' },
      { label: 'إنجازات الأكاديمية', href: '/my-communication-academy-achievements' },
      { label: 'تواصل معنا', href: '/contact' },
    ],
  },
];

export const FOOTER_LEGAL: NavLink[] = [
  { label: 'الأسئلة الأكثر شيوعاً', href: '/common-questions' },
  { label: 'عن أكاديمية اتصالاتي', href: '/about-my-communication' },
  { label: 'سياسة الخصوصية', href: '/privacy' },
  { label: 'الشروط والأحكام', href: '/terms' },
];

export const FOOTER_COLUMNS: { title: string; links: NavLink[] }[] = [
  {
    title: 'الرئيسية',
    links: [
      { label: 'مقالات', href: '/blog' },
      { label: 'الإنجازات', href: '/my-communication-academy-achievements' },
      { label: 'استشارات هندسية', href: '/consultations' },
      { label: 'الورشات', href: '/my-communication-academy-workshop' },
    ],
  },
  {
    title: 'التسجيل والشركاء',
    links: [
      { label: 'سجّل كمنظمة', href: '/register' },
      { label: 'سجّل كمدرب', href: '/register' },
      { label: 'شركاؤنا', href: '/about-my-communication', placeholder: true },
      { label: 'برنامج الشركاء', href: '/about-my-communication', placeholder: true },
      { label: 'برنامج النقاط', href: '/about-my-communication', placeholder: true },
    ],
  },
];

export const FOOTER_CONTACT = {
  title: 'تواصل معنا',
  address: 'عمّان – 38ش. وصفي التل - مجمع الرحمة طابق ٣',
  phone: { label: '00962782626313', href: 'tel:+962782626313' },
  email: { label: 'admin@my-communication.com', href: 'mailto:admin@my-communication.com' },
  website: { label: 'www.my-communication.com', href: 'https://www.my-communication.com' },
} as const;

export const FOOTER_SOCIAL: { label: string; href: string; icon: 'instagram' | 'twitter' | 'linkedin' | 'facebook' }[] = [
  { label: 'Instagram', href: '#', icon: 'instagram' },
  { label: 'X (Twitter)', href: '#', icon: 'twitter' },
  { label: 'LinkedIn', href: '#', icon: 'linkedin' },
  { label: 'Facebook', href: '#', icon: 'facebook' },
];

export const FOOTER_COPYRIGHT = 'جميع الحقوق محفوظة لأكاديمية اتصالاتي';
