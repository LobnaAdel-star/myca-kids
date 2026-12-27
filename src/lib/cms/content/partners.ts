import type { ImageRef } from './shared';

export interface Partner {
  name: string;
  logo: ImageRef;
  countries: string[];
}

export const DEFAULT_PARTNERS: Partner[] = [
  { name: 'C&T', logo: { src: '/figma/about/partner-1.png', alt: 'C&T' }, countries: ['الأردن'] },
  {
    name: 'كلية المنصور الجامعة',
    logo: { src: '/figma/about/partner-2.png', alt: 'كلية المنصور الجامعة' },
    countries: ['العراق'],
  },
  {
    name: 'هيئة تنظيم قطاع الاتصالات - الأردن',
    logo: { src: '/figma/about/partner-3.png', alt: 'هيئة تنظيم قطاع الاتصالات - الأردن' },
    countries: ['الأردن'],
  },
];
