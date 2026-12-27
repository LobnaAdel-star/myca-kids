import type { FormValue, FormValues } from './types';

/** Known values for a signed-in visitor, keyed by form field id. */
export type FormPrefill = Record<string, string | null | undefined>;

/**
 * Lay known values over a form's own defaults. A profile may fill a field; it must never add one or
 * blank one.
 */
export function withPrefill(defaults: FormValues, prefill?: FormPrefill): FormValues {
  if (!prefill) return defaults;
  const out: FormValues = { ...defaults };
  for (const [id, value] of Object.entries(prefill)) {
    if (!(id in out)) continue;
    if (typeof value !== 'string') continue;
    const trimmed = value.trim();
    if (!trimmed) continue;
    out[id] = trimmed as FormValue;
  }
  return out;
}
