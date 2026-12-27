import { DEFAULT_RETURN_URL, firstValue, sanitizeReturnUrl } from '@/components/auth/returnUrl';
import { kidsPath } from '@/lib/kids/routing';

export function kidsReturnUrl(raw: string | string[] | undefined): string {
  const value = sanitizeReturnUrl(firstValue(raw));
  return value === DEFAULT_RETURN_URL ? kidsPath('') : value;
}
