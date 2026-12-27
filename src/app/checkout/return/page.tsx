import { redirect } from 'next/navigation';
import { TABBY_RETURN_PARAM, tabbyReturnFrom } from '@/components/checkout/tabbyReturn';
import { ATTRIBUTION_PARAM_KEYS } from '@/lib/cart/attribution';

export default async function CheckoutReturnPage({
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

  const tabbyReturn = tabbyReturnFrom(first(params.provider), first(params.result));

  const target = new URLSearchParams();
  if (tabbyReturn) target.set(TABBY_RETURN_PARAM, tabbyReturn);
  else if (orderId) target.set('order', orderId);
  for (const key of ATTRIBUTION_PARAM_KEYS) {
    const value = first(params[key]);
    if (value) target.set(key, value);
  }
  const query = target.toString();

  if (tabbyReturn) redirect(`/checkout?${query}`);

  redirect(query ? `/checkout/success?${query}` : '/checkout/success');
}
