import { isApiError } from '@/lib/api';
import type { ID, IsoDate, Lesson, PlayerItem, PlayerSection } from '@/lib/api';
import { ACADEMY_LEARN_LABELS, type LearnLabels } from './labels';
import { MAIN_SITE_URL } from '@/lib/main-site';
import { SITE_URL } from '@/lib/seo/canonical';
import { labPath } from './lab-url';

function sortedSections(sections: PlayerSection[]): PlayerSection[] {
  return [...sections]
    .sort((a, b) => a.position - b.position)
    .map((section) => ({
      ...section,
      items: [...section.items].sort((a, b) => a.position - b.position),
    }));
}

export function flattenItems(sections: PlayerSection[]): PlayerItem[] {
  return sortedSections(sections).flatMap((section) => section.items);
}

export function findItem(sections: PlayerSection[], itemId: ID): PlayerItem | undefined {
  return flattenItems(sections).find((item) => item.id === itemId);
}

export function firstItemId(sections: PlayerSection[]): ID | null {
  return flattenItems(sections)[0]?.id ?? null;
}

export function adjacentItems(
  sections: PlayerSection[],
  itemId: ID,
): { prev: PlayerItem | null; next: PlayerItem | null } {
  const flat = flattenItems(sections);
  const idx = flat.findIndex((item) => item.id === itemId);
  if (idx < 0) return { prev: null, next: null };
  return {
    prev: idx > 0 ? flat[idx - 1] : null,
    next: idx < flat.length - 1 ? flat[idx + 1] : null,
  };
}

export interface LearnPaths {
  basePath: string;
  catalogueLabel: string;
  catalogueHref: string;
  courseBasePath: string;
}

export const ACADEMY_LEARN_PATHS: LearnPaths = {
  basePath: '/learn',
  catalogueLabel: 'الدورات',
  catalogueHref: '/courses',
  courseBasePath: '/courses',
};

export function extractItemId(pathname: string | null, basePath = '/learn'): ID | null {
  if (!pathname) return null;
  const prefix = basePath.split('/').filter(Boolean);
  const segments = pathname.split('/').filter(Boolean);
  const itemIndex = prefix.length + 1;
  if (segments.length <= itemIndex) return null;
  if (prefix.some((part, index) => segments[index] !== part)) return null;
  try {
    return decodeURIComponent(segments[itemIndex]);
  } catch {
    return segments[itemIndex];
  }
}

export function formatDuration(
  minutes: number | null | undefined,
  units: LearnLabels['units'] = ACADEMY_LEARN_LABELS.units,
): string {
  if (minutes == null || minutes <= 0 || Number.isNaN(minutes)) return '';
  const total = Math.round(minutes);
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h > 0) return `${h} ${units.hours} ${String(m).padStart(2, '0')} ${units.minutes}`;
  return `${m} ${units.minutes}`;
}

export function formatDate(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString('ar-u-nu-latn', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function contentTypeLabel(
  type: Lesson['contentType'],
  labels: LearnLabels['contentTypes'] = ACADEMY_LEARN_LABELS.contentTypes,
): string {
  return labels[type];
}

export function errorMessage(err: unknown, fallback: string): string {
  return isApiError(err) ? err.userMessage : fallback;
}

export function describeLock(
  item: PlayerItem | undefined,
  _sections: PlayerSection[],
  _enrolledAt: IsoDate | undefined,
  fallback: string,
  previewOnly: string = ACADEMY_LEARN_LABELS.previewOnly,
): string {
  if (!item) return fallback;
  if (!item.isPreview) {
    return previewOnly;
  }
  return fallback;
}

export function itemHref(courseSlug: string, itemId: ID, basePath = '/learn'): string {
  return `${basePath}/${encodeURIComponent(courseSlug)}/${encodeURIComponent(itemId)}`;
}

const VIDEO_HOST =
  /^(?:www\.|player\.|m\.)?(?:vimeo\.com|youtube\.com|youtu\.be|youtube-nocookie\.com)$/i;

const SHORTCODE = /\[myca_vimeo\b[^\]]*\]/gi;
const SHORTCODE_ID = /\bid\s*=\s*["']?(\d+)/i;
const IFRAME_TAG = /<iframe\b[^>]*>(?:\s*<\/iframe>)?/gi;
const IFRAME_SRC = /\bsrc\s*=\s*["']([^"']*)["']/i;
const ANY_TAG = /<[^>]*>/g;
const BARE_URL = /https?:\/\/[^\s"'<>]+/gi;
const EMPTY_DIV = /<div\b[^>]*>\s*<\/div>/gi;
const CODE_BLOCK = /<(script|style)\b[\s\S]*?<\/\1>/gi;
const MEANINGFUL_TAG = /<(?:img|iframe|table|hr|video|audio|picture|li|blockquote|a)\b/i;

function decodeEntities(value: string): string {
  return value
    .replace(/&#0*38;|&amp;/gi, '&')
    .replace(/&#0*160;|&nbsp;/gi, ' ')
    .trim();
}

function isVideoUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return /^https?:$/.test(url.protocol) && VIDEO_HOST.test(url.hostname);
  } catch {
    return false;
  }
}

interface BodyVideoScan {
  url: string | null;
  cuts: string[];
}

function scanBodyVideo(html: string): BodyVideoScan {
  const cuts: string[] = [];
  const urls: string[] = [];

  for (const match of html.matchAll(SHORTCODE)) {
    const id = SHORTCODE_ID.exec(match[0])?.[1];
    cuts.push(match[0]);
    if (id) urls.push(`https://player.vimeo.com/video/${id}`);
  }

  for (const match of html.matchAll(IFRAME_TAG)) {
    const src = decodeEntities(IFRAME_SRC.exec(match[0])?.[1] ?? '');
    if (!isVideoUrl(src)) continue;
    cuts.push(match[0]);
    urls.push(src);
  }

  for (const match of html.replace(ANY_TAG, ' ').matchAll(BARE_URL)) {
    const raw = match[0];
    const url = decodeEntities(raw);
    if (!isVideoUrl(url)) continue;
    cuts.push(raw);
    urls.push(url);
  }

  return { url: urls[0] ?? null, cuts };
}

function withoutBodyVideo(html: string, cuts: string[]): string {
  let out = cuts.reduce((acc, cut) => acc.split(cut).join(''), html);
  out = out.replace(EMPTY_DIV, '').replace(EMPTY_DIV, '');
  return hasContent(out) ? out : '';
}

function hasContent(html: string): boolean {
  const stripped = html.replace(CODE_BLOCK, ' ');
  if (MEANINGFUL_TAG.test(stripped)) return true;
  return decodeEntities(stripped.replace(ANY_TAG, ' ')) !== '';
}

export interface LessonMedia {
  kind: 'video' | 'audio' | 'image' | 'document' | 'iframe' | 'body' | 'none';
  url: string | null;
  notesHtml: string;
}

const LAB_SITES = [SITE_URL, MAIN_SITE_URL] as const;

export function isInteractiveLab(media: LessonMedia): boolean {
  return media.kind === 'iframe' && labPath(media.url, LAB_SITES) !== null;
}

export function resolveLessonMedia(lesson: Lesson): LessonMedia {
  const body = lesson.body ?? '';
  const scan = scanBodyVideo(body);
  const notesWithoutVideo = withoutBodyVideo(body, scan.cuts);

  if (lesson.contentType === 'video' && lesson.videoUrl) {
    return { kind: 'video', url: lesson.videoUrl, notesHtml: notesWithoutVideo };
  }

  if (lesson.contentType === 'iframe' && lesson.videoUrl) {
    const url = labPath(lesson.videoUrl, LAB_SITES) ?? lesson.videoUrl;
    return { kind: 'iframe', url, notesHtml: notesWithoutVideo };
  }

  const notesIntact = hasContent(body) ? body : '';

  if (lesson.contentType === 'audio' && lesson.audioUrl) {
    return { kind: 'audio', url: lesson.audioUrl, notesHtml: notesIntact };
  }

  if (
    (lesson.contentType === 'document' || lesson.contentType === 'image') &&
    lesson.attachmentUrl
  ) {
    return { kind: lesson.contentType, url: lesson.attachmentUrl, notesHtml: notesIntact };
  }

  if (scan.url) {
    return { kind: 'video', url: scan.url, notesHtml: notesWithoutVideo };
  }

  if (body.trim()) return { kind: 'body', url: null, notesHtml: '' };

  return { kind: 'none', url: null, notesHtml: '' };
}
