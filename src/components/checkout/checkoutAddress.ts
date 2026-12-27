import type { Me } from '@/lib/api';

export interface CheckoutAddressValues {
  address: string;
  city: string;
  postalCode: string;
}

export interface CheckoutAddressFields {
  address?: string;
  city?: string;
  postalCode?: string;
}

export function isTabbyGateway(gateway: string | null | undefined): boolean {
  return gateway === 'tabby' || gateway === 'tabbyae';
}

export function addressValuesFrom(
  me: Pick<Me, 'address' | 'city' | 'postalCode'> | null | undefined,
): CheckoutAddressValues {
  return {
    address: me?.address ?? '',
    city: me?.city ?? '',
    postalCode: me?.postalCode ?? '',
  };
}

export function tabbyAddressRequestFields(
  gateway: string | null | undefined,
  values: CheckoutAddressValues,
): CheckoutAddressFields {
  if (!isTabbyGateway(gateway)) return {};
  return {
    address: values.address.trim(),
    city: values.city.trim(),
    postalCode: values.postalCode.trim(),
  };
}

export function hasCheckoutPhone(
  me: Pick<Me, 'phone'> | null | undefined,
): boolean {
  return typeof me?.phone === 'string' && me.phone.trim().length > 0;
}

export function checkoutPhoneMissing(
  me: Pick<Me, 'phone'> | null | undefined,
  isComplimentary: boolean,
): boolean {
  return !isComplimentary && !hasCheckoutPhone(me);
}
