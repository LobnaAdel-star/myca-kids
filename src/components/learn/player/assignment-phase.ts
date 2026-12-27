import type { BadgeProps } from '@/components/ui';
import type { AssignmentPhase } from '@/lib/api/assignments';
import type { AssignmentLabels } from './assignment-labels';

export interface PhaseMeta {
  label: string;
  variant: BadgeProps['variant'];
}

export function phaseMeta(phase: AssignmentLabels['phase']): Record<AssignmentPhase, PhaseMeta> {
  return {
    not_submitted: { label: phase.notSubmitted, variant: 'neutral' },
    submitted: { label: phase.submitted, variant: 'info' },
    under_review: { label: phase.underReview, variant: 'warning' },
    passed: { label: phase.passed, variant: 'success' },
    failed: { label: phase.failed, variant: 'danger' },
    returned: { label: phase.returned, variant: 'warning' },
  };
}
