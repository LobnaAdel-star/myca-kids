'use client';

import { Elements, PaymentElement, useElements, useStripe } from '@stripe/react-stripe-js';
// /pure: Stripe.js is fetched when loadStripe runs (card form shown), not when this module is
// imported. The default entry injects it on import, so every landing with the pay step loaded
// Stripe (and its m.stripe.com cookie) for visitors who never pay by card.
import { loadStripe } from '@stripe/stripe-js/pure';
import { useMemo, useState } from 'react';
import { Alert, Button, Spinner } from '@/components/ui';
import type { CheckoutSession } from '@/lib/api';

export function StripePaymentForm({
  session,
  onApproved,
}: {
  session: CheckoutSession;
  onApproved: () => void;
}) {
  const stripePromise = useMemo(
    () => (session.publishableKey ? loadStripe(session.publishableKey) : null),
    [session.publishableKey],
  );

  if (!stripePromise || !session.clientSecret) {
    return (
      <Alert variant="danger" title="تعذّر تحميل نموذج البطاقة">
        جلسة Stripe لا تحتوي على بيانات التهيئة المطلوبة. لم يتم خصم أي مبلغ.
      </Alert>
    );
  }

  return (
    <Elements
      stripe={stripePromise}
      options={{
        clientSecret: session.clientSecret,
        locale: 'ar',
        appearance: { theme: 'stripe', variables: { borderRadius: '12px' } },
      }}
    >
      <StripeConfirm orderId={String(session.orderId)} onApproved={onApproved} />
    </Elements>
  );
}

function StripeConfirm({ orderId, onApproved }: { orderId: string; onApproved: () => void }) {
  const stripe = useStripe();
  const elements = useElements();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!stripe || !elements || busy) return;
    setBusy(true);
    setMessage(null);

    const returnUrl = `${window.location.origin}/checkout/return?order=${encodeURIComponent(orderId)}`;
    const { error } = await stripe.confirmPayment({
      elements,
      confirmParams: { return_url: returnUrl },
      redirect: 'if_required',
    });

    if (error) {
      setMessage(error.message ?? 'تعذّر إتمام الدفع. راجع بيانات البطاقة وحاول مجدداً.');
      setBusy(false);
      return;
    }

    onApproved();
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4" dir="rtl">
      <div dir="ltr" className="rounded-xl border border-border bg-card p-3">
        <PaymentElement options={{ layout: 'tabs' }} />
      </div>
      {message ? (
        <Alert variant="danger" title="تعذّر إتمام الدفع">{message}</Alert>
      ) : null}
      <Button type="submit" block size="lg" disabled={!stripe || busy} aria-busy={busy}>
        {busy ? <Spinner size="sm" /> : null}
        {busy ? 'جارٍ تأكيد الدفع…' : 'تأكيد الدفع بالبطاقة'}
      </Button>
    </form>
  );
}
