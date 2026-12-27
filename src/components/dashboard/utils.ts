import type { Enrollment, EnrollmentStatus } from '@/lib/api';
import { accessEnded, enrolmentCta, type EnrolmentCta } from '@/lib/api/enrolment-status';

export function progressPercent(item: Enrollment): number {
  return Math.max(0, Math.min(100, item.progressPercent ?? 0));
}

export function isCompleted(item: Enrollment): boolean {
  return item.status === 'completed' || Boolean(item.completedAt) || progressPercent(item) >= 100;
}

export function isInProgress(item: Enrollment): boolean {
  const pct = progressPercent(item);
  return pct > 0 && !isCompleted(item);
}

export function isNotStarted(item: Enrollment): boolean {
  return progressPercent(item) === 0 && !isCompleted(item);
}

export type LearningCta = EnrolmentCta;

export function learningCta(item: Enrollment): LearningCta {
  return enrolmentCta(item.status, isCompleted(item), isInProgress(item));
}

export const CTA_LABEL: Record<LearningCta, string> = {
  start: 'ابدأ الدورة',
  continue: 'استئناف',
  review: 'مراجعة الدورة',
  view: 'عرض الدورة',
};

export function learningHref(item: Enrollment): string {
  const slug = item.course.slug;
  if (accessEnded(item.status)) {
    return `/courses/${encodeURIComponent(slug)}`;
  }
  if (item.lastItemId) {
    return `/learn/${encodeURIComponent(slug)}/${encodeURIComponent(item.lastItemId)}`;
  }
  return `/learn/${encodeURIComponent(slug)}`;
}

export function formatDate(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString('ar-EG-u-nu-latn', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export interface LearningStats {
  enrolled: number;
  inProgress: number;
  completed: number;
}

export function computeStats(items: Enrollment[]): LearningStats {
  return items.reduce<LearningStats>(
    (acc, item) => {
      acc.enrolled += 1;
      if (isCompleted(item)) acc.completed += 1;
      else if (isInProgress(item)) acc.inProgress += 1;
      return acc;
    },
    { enrolled: 0, inProgress: 0, completed: 0 },
  );
}

export const ENROLLMENT_STATUS_META: Record<
  EnrollmentStatus,
  { label: string; variant: 'success' | 'warning' | 'danger' | 'neutral' }
> = {
  active: { label: 'نشطة', variant: 'neutral' },
  completed: { label: 'مكتملة', variant: 'success' },
  expired: { label: 'منتهية', variant: 'warning' },
  revoked: { label: 'ملغاة', variant: 'danger' },
};
