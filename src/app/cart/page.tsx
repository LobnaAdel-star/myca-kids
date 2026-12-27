import type { Metadata } from 'next';
import { Container } from '@/components/layout';
import { CartPrefill, CartView } from '@/components/checkout';
import { Alert } from '@/components/ui';
import { getBundle } from '@/lib/api/bundles';
import { publicServerHttp } from '@/lib/api/http.server';
import { MAX_CART_ITEMS, prefillCourseItems, type CartItem } from '@/lib/cart';
import {
  HANDOFF_BUNDLES_PARAM,
  HANDOFF_COUPON_PARAM,
  HANDOFF_COURSES_PARAM,
  HANDOFF_DEVICE_LIMIT_VALUE,
  HANDOFF_FAILURE_PARAM,
  HANDOFF_FAILURE_VALUE,
  readBundleIds,
  readCouponCode,
  readCourseIds,
} from '@/lib/cart/handoff';

export const metadata: Metadata = {
  title: 'سلّة الشراء',
  description: 'الدورات التي أضفتها إلى سلّتك.',
  robots: { index: false, follow: false },
};

type SearchParams = Record<string, string | string[] | undefined>;

function single(value: string | string[] | undefined): string | null {
  return typeof value === 'string' ? value : null;
}

async function prefillBundles(bundleIds: string[]): Promise<CartItem[]> {
  const bundles = await Promise.all(
    bundleIds.map((id) => getBundle(publicServerHttp, id).catch(() => null)),
  );
  return bundles.filter((bundle) => bundle !== null).map((bundle) => ({
    type: 'bundle',
    id: String(bundle.id),
    slug: bundle.slug,
    title: bundle.title,
    thumbnailUrl: bundle.thumbnailUrl,
  }));
}

export default async function CartPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const couponCode = readCouponCode(single(params[HANDOFF_COUPON_PARAM]));
  const [courses, bundles] = await Promise.all([
    prefillCourseItems(publicServerHttp, readCourseIds(single(params[HANDOFF_COURSES_PARAM]), MAX_CART_ITEMS)),
    prefillBundles(readBundleIds(single(params[HANDOFF_BUNDLES_PARAM]), MAX_CART_ITEMS)),
  ]);
  const items = [...courses, ...bundles];
  const prefill = items.length > 0 || couponCode !== null;

  return (
    <Container className="flex flex-1 flex-col gap-8 py-10">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          سلّة الشراء
        </h1>
        <p className="text-muted-foreground">راجع دوراتك ثم أكمل الدفع.</p>
      </header>

      {params[HANDOFF_FAILURE_PARAM] === HANDOFF_FAILURE_VALUE && (
        <Alert variant="warning" title="انتهت صلاحية رابط الشراء">
          ارجع إلى التطبيق وافتح رابط شراء جديدًا.
        </Alert>
      )}
      {params[HANDOFF_FAILURE_PARAM] === HANDOFF_DEVICE_LIMIT_VALUE && (
        <Alert variant="warning" title="بلغت الحد الأقصى للأجهزة">
          سجّل الخروج من أحد الأجهزة المسجّلة ثم أعد فتح رابط الشراء من التطبيق.
        </Alert>
      )}
      {prefill && <CartPrefill items={items} couponCode={couponCode} />}
      <CartView />
    </Container>
  );
}
