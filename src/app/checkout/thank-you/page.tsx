import { redirect } from 'next/navigation';
import { ATTRIBUTION_PARAM_KEYS } from '@/lib/cart/attribution';

export default async function CheckoutThankYouPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;

  function first(value: string | string[] | undefined): string | null {
    const raw = Array.isArray(value) ? value[0] : value;
    const trimmed = raw?.trim();
    return trimmed ? trimmed : null;
  }

  const orderId =
    first(params.order) ??
    first(params.order_id) ??
    first(params.lp_order_id) ??
    first(params.orderId);

  const target = new URLSearchParams();
  if (orderId) target.set('order', orderId);
  for (const key of ATTRIBUTION_PARAM_KEYS) {
    const value = first(params[key]);
    if (value) target.set(key, value);
  }
  const query = target.toString();

  redirect(query ? `/checkout/success?${query}` : '/checkout/success');
}
