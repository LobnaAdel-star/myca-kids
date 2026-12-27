export type TabbyReturn = 'cancelled' | 'failed';

export const TABBY_RETURN_PARAM = 'tabby';

const TABBY_STORES: readonly string[] = ['tabby', 'tabbyae'];

const OUTCOME_BY_RESULT: Record<string, TabbyReturn> = { cancel: 'cancelled', failure: 'failed' };

export function tabbyReturnFrom(provider: string | null, result: string | null): TabbyReturn | null {
  if (provider === null || result === null || !TABBY_STORES.includes(provider)) return null;
  return Object.hasOwn(OUTCOME_BY_RESULT, result) ? OUTCOME_BY_RESULT[result] : null;
}

export function readTabbyReturn(value: string | string[] | undefined): TabbyReturn | null {
  return value === 'cancelled' || value === 'failed' ? value : null;
}
