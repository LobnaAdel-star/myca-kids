import type { SanityImageCrop, SanityImageHotspot, SanityReference } from '@sanity/image-url';
import type { Locale } from '../i18n/locale';
import type { LandingTexts } from '../landing/texts';
import type { ImageRef, PortableContent, SeoFields, SocialPlatform } from './content/shared';

export interface CmsImage {
  asset: SanityReference;
  crop?: SanityImageCrop;
  hotspot?: SanityImageHotspot;
  alt: string | null;
}

export interface CmsLink {
  label: string;
  href: string;
  external: boolean;
  triggerOnly: boolean;
  children: CmsLink[] | null;
}

export interface CmsSeo {
  metaTitle: string | null;
  metaDescription: string | null;
  canonical: string | null;
  ogImage: CmsImage | null;
  noindex: boolean | null;
  keywords: string[] | null;
}

export interface CmsSocialLink {
  platform: SocialPlatform;
  url: string;
}

export interface SiteSettings {
  brandName: string | null;
  logo: CmsImage | null;
  contact: {
    address: string | null;
    phone: string | null;
    email: string | null;
    website: string | null;
  } | null;
  social: CmsSocialLink[] | null;
  whatsappNumber: string | null;
  copyright: string | null;
  organization: {
    legalName: string | null;
    foundingDate: string | null;
    sameAs: string[] | null;
  } | null;
}

export interface SeoDefaults {
  titleTemplate: string | null;
  defaultTitle: string | null;
  defaultDescription: string | null;
  ogImage: CmsImage | null;
  searchConsoleVerification: string | null;
}

export interface FooterColumn {
  title: string;
  links: CmsLink[];
}

export interface Navigation {
  header: CmsLink[] | null;
  footerLegal: CmsLink[] | null;
  footerColumns: FooterColumn[] | null;
}

export interface LegalPage {
  title: string;
  intro: string | null;
  body: unknown[];
  updatedAt: string | null;
  seo: CmsSeo | null;
}

export type LandingSectionType =
  | 'heroLandingSection'
  | 'statsLandingSection'
  | 'textLandingSection'
  | 'outcomesLandingSection'
  | 'curriculumLandingSection'
  | 'planLandingSection'
  | 'toolsLandingSection'
  | 'projectsLandingSection'
  | 'audienceLandingSection'
  | 'trainersLandingSection'
  | 'scheduleLandingSection'
  | 'registrationLandingSection'
  | 'faqLandingSection'
  | 'richTextLandingSection'
  | 'videoLandingSection'
  | 'documentLandingSection'
  | 'galleryLandingSection'
  | 'vrShowroomLandingSection'
  | 'labLandingSection'
  | 'pricingLandingSection'
  | 'ctaLandingSection';

export interface LandingCta {
  label: string;
  href: string;
}

export interface LandingFile {
  url?: string | null;
  mimeType?: string | null;
  size?: number | null;
}

export interface LandingDocument {
  title?: string | null;
  description?: string | null;
  file?: LandingFile | null;
}

export interface LandingPlanPhase {
  key?: string;
  title?: string;
  label?: string;
}

export interface LandingPlanWeek {
  number?: number;
  title?: string;
  detailTitle?: string;
  phase?: string;
  description?: string;
  topics?: string[];
  skill?: string;
  /** The week's "what you gain" line (course landings show it when the week opens). */
  outcome?: string;
  image?: ImageRef | null;
  lectures?: LandingTitledText[] | null;
}

export interface LandingLabShot {
  title?: string | null;
  image?: ImageRef | null;
}

export interface LandingLabHotspot {
  label?: string;
  title?: string;
  body?: string;
}

export interface LandingLabScenario {
  heading?: string;
  eyebrow?: string;
  title?: string;
  subtitle?: string;
  image?: ImageRef | null;
  previewImage?: ImageRef | null;
}

export interface LandingVrScene {
  title?: string;
  description?: string;
  images?: ImageRef[] | null;
}

export interface LandingTitledText {
  title?: string;
  description?: string;
}

export interface LandingTrainer {
  _id: string;
  name?: string;
  role?: string;
  bio?: string | null;
  credentials?: string[] | null;
  photo?: ImageRef | null;
}

export interface LandingPageSection {
  _type: LandingSectionType;
  isDefault?: boolean;
  eyebrow?: string | null;
  title?: string | null;
  description?: string | null;
  image?: ImageRef | null;
  primaryCta?: LandingCta | null;
  secondaryCta?: LandingCta | null;
  items?: Array<{
    value?: string;
    label?: string;
    number?: string;
    title?: string;
    description?: string;
    topics?: string[];
    outcome?: string;
    diagram?: string;
    icon?: ImageRef | null;
    flow?: string;
    question?: string;
    answer?: PortableContent;
    chip?: string | null;
  }> | null;
  titleAccent?: string | null;
  caption?: string | null;
  highlights?: string[] | null;
  points?: string[] | null;
  diagram?: string | null;
  diagramTitle?: string | null;
  diagramSubtitle?: string | null;
  diagramNote?: string | null;
  diagramSteps?: Array<{ label?: string; detail?: string }> | null;
  trainers?: LandingTrainer[] | null;
  note?: string | null;
  paymentNote?: string | null;
  badgeIcon?: ImageRef | null;
  layout?: string | null;
  chips?: string[] | null;
  backdrop?: ImageRef | null;
  hotspots?: LandingLabHotspot[] | null;
  gallery?: LandingLabShot[] | null;
  stats?: string[] | null;
  scenario?: LandingLabScenario | null;
  previewHeading?: string | null;
  buttonLabel?: string | null;
  scenes?: LandingVrScene[] | null;
  accessTitle?: string | null;
  accessMethods?: LandingTitledText[] | null;
  accessNote?: string | null;
  eligibility?: string | null;
  phases?: LandingPlanPhase[] | null;
  weeks?: LandingPlanWeek[] | null;
  featureInHero?: boolean | null;
  features?: Array<{
    title?: string;
    description?: string;
    icon?: ImageRef | null;
    iconKey?: string;
  }> | null;
  prerequisites?: string[] | null;
  projects?: Array<{ tag?: string; title?: string; description?: string }> | null;
  body?: PortableContent | null;
  video?: LandingFile | null;
  vimeoUrl?: string | null;
  poster?: ImageRef | null;
  documents?: LandingDocument[] | null;
  images?: ImageRef[] | null;
}

export type LandingPageKind = 'bootcamp' | 'course';

export interface LandingPage {
  pageKind?: LandingPageKind;
  title: string;
  slug: string;
  bootcampSlug: string;
  language: Locale;
  management?: string | null;
  texts?: LandingTexts | null;
  heroVideoUrl?: string | null;
  labVideoUrl?: string | null;
  networkTexts?: Array<{ key: string; value: string }> | null;
  dataAnalysisTexts?: Array<{ key: string; value: string }> | null;
  fiberTexts?: Array<{ key: string; value: string }> | null;
  aiTexts?: Array<{ key: string; value: string }> | null;
  detailsPdf?: LandingFile | null;
  hiddenSections?: LandingSectionType[];
  sections: LandingPageSection[];
  seo: SeoFields | null;
}

