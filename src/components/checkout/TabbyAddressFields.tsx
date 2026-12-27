'use client';

import { Input, Label } from '@/components/ui';
import type { CheckoutAddressValues } from './checkoutAddress';

export interface TabbyAddressFieldErrors {
  address?: string;
  city?: string;
  postalCode?: string;
}

interface TabbyAddressFieldsProps {
  values: CheckoutAddressValues;
  errors: TabbyAddressFieldErrors;
  disabled?: boolean;
  onChange: (field: keyof CheckoutAddressValues, value: string) => void;
}

export function TabbyAddressFields({
  values,
  errors,
  disabled,
  onChange,
}: TabbyAddressFieldsProps) {
  return (
    <section
      aria-labelledby="checkout-address-heading"
      className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4"
    >
      <div className="flex flex-col gap-1 text-start">
        <h3 id="checkout-address-heading" className="text-sm font-semibold text-foreground">
          عنوان الفاتورة
        </h3>
        <p className="text-xs leading-relaxed text-muted-foreground">
          تتطلّب تابي إدخال العنوان والمدينة والرمز البريدي قبل المتابعة.
        </p>
      </div>

      <AddressField
        id="checkout-address"
        label="العنوان"
        value={values.address}
        error={errors.address}
        autoComplete="street-address"
        disabled={disabled}
        onChange={(value) => onChange('address', value)}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <AddressField
          id="checkout-city"
          label="المدينة"
          value={values.city}
          error={errors.city}
          autoComplete="address-level2"
          disabled={disabled}
          onChange={(value) => onChange('city', value)}
        />

        <AddressField
          id="checkout-postal"
          label="الرمز البريدي"
          value={values.postalCode}
          error={errors.postalCode}
          autoComplete="postal-code"
          disabled={disabled}
          onChange={(value) => onChange('postalCode', value)}
        />
      </div>
    </section>
  );
}

interface AddressFieldProps {
  id: string;
  label: string;
  value: string;
  error?: string;
  autoComplete: string;
  disabled?: boolean;
  onChange: (value: string) => void;
}

function AddressField({
  id,
  label,
  value,
  error,
  autoComplete,
  disabled,
  onChange,
}: AddressFieldProps) {
  const errorId = `${id}-error`;

  return (
    <div className="flex min-w-0 flex-col gap-2 text-start">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        value={value}
        autoComplete={autoComplete}
        disabled={disabled}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        onChange={(event) => onChange(event.target.value)}
      />
      {error && (
        <p id={errorId} role="alert" className="text-xs font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
