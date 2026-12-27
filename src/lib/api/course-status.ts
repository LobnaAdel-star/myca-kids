import type { CourseStatus } from './types';

/**
 * The API's status names, in the names the studio shows. The one rename is `active`, which the
 * studio calls published; everything else keeps the API's word, and a status this build does not
 * know still has to land somewhere a badge can render.
 */
export function mapCourseStatus(value: unknown): CourseStatus {
  const status = typeof value === 'string' ? value : '';

  switch (status) {
    case 'active':
      return 'published';
    case 'draft':
    case 'pending':
    case 'inactive':
    case 'upcoming':
    case 'private':
    case 'rejected':
    case 'enrollment_closed':
      return status;
    default:
      return 'draft';
  }
}
