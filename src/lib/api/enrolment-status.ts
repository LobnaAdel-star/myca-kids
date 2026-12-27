import type { EnrollmentStatus } from './types';

export function enrolmentStatus(
  expiresAt: string | null,
  isCompleted: boolean,
  now: Date = new Date(),
): EnrollmentStatus {
  if (expiresAt !== null && hasEnded(expiresAt, now)) return 'expired';
  return isCompleted ? 'completed' : 'active';
}

function hasEnded(expiresAt: string, now: Date): boolean {
  const ends = new Date(expiresAt);
  return !Number.isNaN(ends.getTime()) && ends.getTime() <= now.getTime();
}

export function accessEnded(status: EnrollmentStatus): boolean {
  return status === 'expired' || status === 'revoked';
}

export type EnrolmentCta = 'start' | 'continue' | 'review' | 'view';

export function enrolmentCta(
  status: EnrollmentStatus,
  completed: boolean,
  hasProgress: boolean,
): EnrolmentCta {
  if (accessEnded(status)) return 'view';
  if (completed) return 'review';
  if (hasProgress) return 'continue';
  return 'start';
}
