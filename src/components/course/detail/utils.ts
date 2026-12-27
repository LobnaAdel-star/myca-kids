import {
  ClipboardList,
  HelpCircle,
  PlayCircle,
  type LucideIcon,
} from 'lucide-react';
import type { CourseLevel, ItemType } from '@/lib/api/types';

export const ITEM_TYPE_META: Record<ItemType, { icon: LucideIcon; label: string }> = {
  lesson: { icon: PlayCircle, label: 'درس' },
  quiz: { icon: HelpCircle, label: 'اختبار' },
  assignment: { icon: ClipboardList, label: 'واجب' },
};

export const DIFFICULTY_LABEL: Record<CourseLevel, string> = {
  beginner: 'مبتدئ',
  intermediate: 'متوسّط',
  advanced: 'متقدّم',
  all_levels: 'كل المستويات',
};

export const SECTION_HEADING_CLASS = 'text-xl font-bold text-section-title';

export function formatDurationMinutes(totalMinutes: number): string | null {
  if (!totalMinutes || totalMinutes <= 0) return null;
  const hours = Math.floor(totalMinutes / 60);
  const minutes = Math.round(totalMinutes % 60);
  if (hours > 0) return minutes > 0 ? `${hours} س ${minutes} د` : `${hours} س`;
  return `${Math.max(1, minutes)} د`;
}

export function formatDate(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString('ar-EG-u-nu-latn', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export type CourseTab = 'overview' | 'content' | 'reviews';

const TABS: readonly CourseTab[] = ['overview', 'content', 'reviews'];

export function parseTab(raw: string | string[] | undefined): CourseTab {
  const value = Array.isArray(raw) ? raw[0] : raw;
  return TABS.includes(value as CourseTab) ? (value as CourseTab) : 'overview';
}
