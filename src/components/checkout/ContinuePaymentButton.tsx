'use client';

import { useMutation } from '@tanstack/react-query';
import { CreditCard } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Alert, Button, Spinner } from '@/components/ui';
import {
  checkoutErrorMessage,
  resumeOrderPayment,
  type CheckoutSession,
  type ID,
} from '@/lib/api';
import { clientHttp } from '@/lib/api/http';
import { isTabbyGateway } from './checkoutAddress';
import { trustedTabbyCheckoutUrl } from './tabbyCheckoutUrl';
import { trustedTapCheckoutUrl } from './tapCheckoutUrl';

class UnsafePaymentRedirectError extends Error {}
class UnsupportedPaymentFlowError extends Error {}

function hostedDestination(session: CheckoutSession): URL {
  if (!session.redirectUrl) throw new UnsafePaymentRedirectError();

  let destination: URL;
  try {
    destination = new URL(session.redirectUrl);
  } catch {
    throw new UnsafePaymentRedirectError();
  }

  if (
    destination.protocol !== 'https:' ||
    destination.username !== '' ||
    destination.password !== ''
  ) {
    throw new UnsafePaymentRedirectError();
  }

  if (session.provider === 'tap' && trustedTapCheckoutUrl(session.redirectUrl) === null) {
    throw new UnsafePaymentRedirectError();
  }

  if (isTabbyGateway(session.provider) && trustedTabbyCheckoutUrl(session.redirectUrl) === null) {
    throw new UnsafePaymentRedirectError();
  }

  return destination;
}

export function ContinuePaymentButton({
  orderId,
  className,
}: {
  orderId: ID;
  className?: string;
}) {
  const router = useRouter();
  const resume = useMutation({
    mutationFn: async () => {
      const session = await resumeOrderPayment(clientHttp, orderId);
      if (session.mode === 'client_sdk') throw new UnsupportedPaymentFlowError();
      return {
        session,
        destination: session.mode === 'redirect' ? hostedDestination(session) : null,
      };
    },
    onSuccess: ({ session, destination }) => {
      if (session.mode === 'none') {
        router.push(`/checkout/success?order=${encodeURIComponent(String(orderId))}`);
        return;
      }

      if (session.mode !== 'redirect' || destination === null) return;

      window.location.assign(destination.toString());
    },
  });

  return (
    <div className="flex flex-col gap-2">
      <Button
        type="button"
        size="sm"
        className={className}
        onClick={() => resume.mutate()}
        disabled={resume.isPending}
      >
        {resume.isPending ? (
          <Spinner size="sm" className="text-current" />
        ) : (
          <CreditCard className="size-4" aria-hidden />
        )}
        <span>{resume.isPending ? 'جارٍ فتح صفحة الدفع…' : 'متابعة الدفع'}</span>
      </Button>

      {resume.isError && (
        <Alert variant="danger" title="تعذّر متابعة الدفع">
          {resume.error instanceof UnsafePaymentRedirectError ||
          resume.error instanceof UnsupportedPaymentFlowError
            ? 'تعذّر فتح رابط دفع آمن لهذا الطلب. أعِد المحاولة بعد قليل.'
            : checkoutErrorMessage(resume.error)}
        </Alert>
      )}
    </div>
  );
}
