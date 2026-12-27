import type { FormDisplayMode, FormDisplayOverride, FormField } from './types';

export interface FormStep {
  heading: FormField | null;
  fields: FormField[];
}

export function splitSteps(fields: FormField[]): FormStep[] {
  const steps: FormStep[] = [{ heading: null, fields: [] }];
  for (const field of fields) {
    const current = steps[steps.length - 1];
    if (field.type !== 'step') {
      current.fields.push(field);
    } else if (current.heading === null && current.fields.length === 0) {
      current.heading = field;
    } else {
      steps.push({ heading: field, fields: [] });
    }
  }
  return steps;
}

export function resolveDisplayMode(
  formMode: FormDisplayMode,
  override: FormDisplayOverride | undefined,
  stepCount: number,
): FormDisplayMode {
  const mode = override && override !== 'inherit' ? override : formMode;
  return mode === 'multi_step' && stepCount > 1 ? 'multi_step' : 'single';
}

export function stepIndexOfField(steps: FormStep[], fieldId: string): number {
  const index = steps.findIndex((step) => step.fields.some((field) => field.id === fieldId));
  return index < 0 ? 0 : index;
}
