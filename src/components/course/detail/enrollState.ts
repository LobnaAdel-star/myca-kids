/** How long the button keeps waiting for the refreshed server data before letting go. */
export const ENROL_WAIT_MS = 8000;

export interface EnrolAttempt {
  /** The enrolment request is in flight. */
  enrolling: boolean;
  /** The request resolved, but the refreshed page has not said "enrolled" yet. */
  requested: boolean;
  /** The enrolled flag from the server data. */
  isEnrolled: boolean;
}

/**
 * Whether the enrol button has to stay in its busy state.
 *
 * The POST resolving is not the same as being enrolled: the enrolled state arrives with the
 * refreshed server data. Staying busy across that gap is what stops a second tap from firing a
 * second enrolment. The release after ENROL_WAIT_MS is the timer the hook sets, so the ceiling
 * lives in one place.
 */
export function courseEnrollBusy({ enrolling, requested, isEnrolled }: EnrolAttempt): boolean {
  if (isEnrolled) return false;
  return enrolling || requested;
}
