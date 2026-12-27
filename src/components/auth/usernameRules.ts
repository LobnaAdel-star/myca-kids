export const USERNAME_PATTERN = /^[a-z0-9](?:[a-z0-9]|[._-](?=[a-z0-9]))*$/;

export const USERNAME_CHECK_PATH = '/auth/username-available';

export interface UsernameAvailability {
  available: boolean;
  reason: string | null;
}

export type AvailabilityVerdict = 'available' | 'taken' | 'unavailable' | null;

export function availabilityVerdict(
  result: UsernameAvailability | undefined,
  failed: boolean,
): AvailabilityVerdict {
  if (failed || !result) return null;
  if (result.available) return 'available';
  if (result.reason === 'taken') return 'taken';
  if (result.reason === 'invalid' || result.reason === 'reserved') return 'unavailable';
  return null;
}
