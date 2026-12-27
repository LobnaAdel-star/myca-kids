export interface ImageCrop {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

export interface ImageHotspot {
  x: number;
  y: number;
  height: number;
  width: number;
}

export interface ImageRef {
  src: string;
  alt: string;
  asset?: { _ref: string } | null;
  crop?: ImageCrop | null;
  hotspot?: ImageHotspot | null;
}

export interface Hero {
  breadcrumb: string;
  title: string;
  subtitle: string | null;
}

export interface Heading {
  title: string;
  description: string | null;
}

export interface Accent {
  before: string | null;
  accent: string;
  after: string | null;
}

export interface Cta {
  label: string;
  href: string;
}

export interface Feature {
  icon: ImageRef;
  title: string;
  description: string;
}

export interface Stat {
  value: string;
  label: string;
}

export type SocialPlatform = 'instagram' | 'twitter' | 'linkedin' | 'facebook' | 'youtube' | 'telegram' | 'whatsapp';

type PortableSpan = {
  _type: 'span';
  _key: string;
  text: string;
  marks: string[];
};

export type PortableBlock = {
  _type: 'block';
  _key: string;
  style: 'normal';
  markDefs: [];
  children: PortableSpan[];
  listItem?: 'bullet';
  level?: 1;
};

export type PortableContent = Array<{ _type: string; _key: string; [field: string]: unknown }>;

export interface FaqItem {
  question: string;
  answer: PortableContent;
}

export interface SeoFields {
  metaTitle: string | null;
  metaDescription: string | null;
  canonical: string | null;
  ogImage: ImageRef | null;
  noindex: boolean;
  keywords: string[] | null;
}

export const NO_SEO: SeoFields = {
  metaTitle: null,
  metaDescription: null,
  canonical: null,
  ogImage: null,
  noindex: false,
  keywords: null,
};

export function para(text: string, key: string): PortableBlock {
  return {
    _type: 'block',
    _key: key,
    style: 'normal',
    markDefs: [],
    children: [{ _type: 'span', _key: `${key}s`, text, marks: [] }],
  };
}

export interface BulletItem {
  title: string;
  lines?: string[];
}

export function bullets(items: BulletItem[], key: string): PortableBlock[] {
  return items.map((item, index) => {
    const blockKey = `${key}b${index}`;
    const children: PortableSpan[] = [
      { _type: 'span', _key: `${blockKey}t`, text: item.title, marks: ['strong'] },
    ];

    if (item.lines?.length) {
      children.push({ _type: 'span', _key: `${blockKey}l`, text: `\n${item.lines.join('\n')}`, marks: [] });
    }

    return {
      _type: 'block',
      _key: blockKey,
      style: 'normal',
      markDefs: [],
      listItem: 'bullet',
      level: 1,
      children,
    };
  });
}
