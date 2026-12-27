import type { Metadata } from 'next';
import { Container } from '@/components/layout';
import { CheckoutPanel } from '@/components/checkout';
import { readTabbyReturn, TABBY_RETURN_PARAM } from '@/components/checkout/tabbyReturn';

export const metadata: Metadata = {
  title: 'إتمام الشراء',
  description: 'اختر وسيلة الدفع وأكمل شراء دوراتك.',
  robots: { index: false, follow: false },
};

type SearchParams = Record<string, string | string[] | undefined>;

export default async function CheckoutPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;

  return (
    <Container className="flex flex-1 flex-col gap-8 py-10">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
          إتمام الشراء
        </h1>
        <p className="text-muted-foreground">
          راجع طلبك واختر وسيلة الدفع. يتم تفعيل الدورات بعد تأكيد البوّابة للعملية.
        </p>
      </header>

      <CheckoutPanel tabbyReturn={readTabbyReturn(params[TABBY_RETURN_PARAM])} />
    </Container>
  );
}
