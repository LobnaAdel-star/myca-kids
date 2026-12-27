import type { Bootcamp, Course } from '../api/types';
import type { LandingPage, LandingPageKind, LandingPageSection } from '../cms/types';

export function landingPathFor(slug: string, kind: LandingPageKind = 'bootcamp'): string {
  const segment = encodeURIComponent(slug);
  return kind === 'course' ? `/courses/${segment}/landing` : `/bootcamps/${segment}`;
}

export interface ResolvedLanding {
  page: LandingPage;
  isTemporary: boolean;
}

const asDefault = (section: LandingPageSection): LandingPageSection => ({ ...section, isDefault: true });

export const INDEPENDENT = 'independent';

export function completeLanding(published: LandingPage, defaults: LandingPage): LandingPage {
  const order = defaults.sections.map(({ _type }) => _type);
  const taken = new Set([...published.sections.map(({ _type }) => _type), ...(published.hiddenSections ?? [])]);
  const sections = [...published.sections];

  for (const source of defaults.sections) {
    if (taken.has(source._type)) continue;
    taken.add(source._type);
    const rank = order.indexOf(source._type);
    const next = sections.findIndex(({ _type }) => order.indexOf(_type) > rank);
    sections.splice(next === -1 ? sections.length : next, 0, asDefault(source));
  }

  return { ...published, sections };
}

export function resolveLanding(published: LandingPage | null, fallback: LandingPage): ResolvedLanding {
  if (published?.sections?.length) return { page: published.management === INDEPENDENT ? published : completeLanding(published, fallback), isTemporary: false };
  return { page: { ...fallback, sections: fallback.sections.map(asDefault) }, isTemporary: true };
}

export type LandingFactKey = 'duration' | 'date' | 'time' | 'deadline' | 'location';

export interface LandingFact {
  key: LandingFactKey;
  label: string;
  value: string;
}

export interface FactSource {
  durationLabel: string | null;
  startDate: string | null;
  endDate: string | null;
  startTime: string | null;
  endTime: string | null;
  registrationDeadline: string | null;
  locations: { name: string }[];
}

export interface FactWording {
  facts: Record<LandingFactKey, string>;
  factSeparators: { range: string; time: string; list: string };
}

function joined(from: string | null, to: string | null, separator: string): string | null {
  if (from && to) return `${from}${separator}${to}`;
  return from ?? to;
}

export function courseHeroImage(page: LandingPage, course: Pick<Course, 'thumbnailUrl' | 'title'>): LandingPage {
  const src = course.thumbnailUrl;
  if (!src) return page;
  return {
    ...page,
    sections: page.sections.map((section) => section._type === 'heroLandingSection' && section.isDefault
      ? { ...section, image: { src, alt: course.title } }
      : section),
  };
}

export function courseFacts(source: Pick<Course, 'durationMinutes'>, wording: FactWording & { numberLocale: string }): LandingFact[] {
  if (source.durationMinutes <= 0) return [];
  const hours = Math.floor(source.durationMinutes / 60);
  const minutes = Math.round(source.durationMinutes % 60);
  const format = (value: number, unit: string) => new Intl.NumberFormat(wording.numberLocale, { style: 'unit', unit }).format(value);
  const value = [hours ? format(hours, 'hour') : null, minutes ? format(minutes, 'minute') : null].filter(Boolean).join(' ');
  return value ? [{ key: 'duration', label: wording.facts.duration, value }] : [];
}

/** The earliest date still offered (the API drops passed ones), else the bootcamp's own. */
export function nextStartDate(bootcamp: Pick<Bootcamp, 'startDate' | 'openEnrolment'>): string | null {
  return [...(bootcamp.openEnrolment?.startDates ?? [])].sort()[0] ?? bootcamp.startDate;
}

export function bootcampFacts(source: FactSource, { facts: labels, factSeparators: separators }: FactWording): LandingFact[] {
  const facts: Array<[LandingFactKey, string | null]> = [
    ['duration', source.durationLabel],
    ['date', joined(source.startDate, source.endDate, separators.range)],
    ['time', joined(source.startTime, source.endTime, separators.time)],
    ['deadline', source.registrationDeadline],
    ['location', source.locations.map((location) => location.name).join(separators.list) || null],
  ];
  return facts.flatMap(([key, value]) => (value ? [{ key, label: labels[key], value }] : []));
}
