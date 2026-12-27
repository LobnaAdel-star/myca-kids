'use client';

import {
  PayPalButtons,
  PayPalCardFieldsForm,
  PayPalCardFieldsProvider,
  PayPalScriptProvider,
  usePayPalCardFields,
} from '@paypal/react-paypal-js';
import { useRef, useState } from 'react';
import { Alert, Button, Spinner } from '@/components/ui';
import {
  capturePayPalOrder,
  checkoutErrorMessage,
  type CheckoutSession,
} from '@/lib/api';
import { clientHttp } from '@/lib/api/http';

interface PayPalPaymentFormProps {
  clientId: string;
  currency: string;
  cardFieldsAvailable: boolean;
  createSession: () => Promise<CheckoutSession>;
  onSessionCreated: (session: CheckoutSession) => void;
  onApproved: (session: CheckoutSession) => void;
}

export function PayPalPaymentForm(props: PayPalPaymentFormProps) {
  const sessionRef = useRef<CheckoutSession | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function createOrder(): Promise<string> {
    setMessage(null);
    try {
      const session = await props.createSession();
      if (!session.token) throw new Error('missing PayPal order token');
      sessionRef.current = session;
      props.onSessionCreated(session);
      return session.token;
    } catch (error) {
      setMessage(checkoutErrorMessage(error));
      throw error;
    }
  }

  async function approve(): Promise<void> {
    const session = sessionRef.current;
    if (!session) throw new Error('missing checkout session');
    try {
      await capturePayPalOrder(clientHttp, session.orderId);
      props.onApproved(session);
    } catch (error) {
      setMessage(checkoutErrorMessage(error));
      throw error;
    }
  }

  return (
    <PayPalScriptProvider
      options={{
        clientId: props.clientId,
        currency: props.currency,
        intent: 'capture',
        components: props.cardFieldsAvailable ? 'buttons,card-fields' : 'buttons',
        locale: 'ar_EG',
      }}
    >
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <p className="text-sm font-semibold text-foreground">الدفع بحساب PayPal</p>
          <PayPalButtons
            style={{ layout: 'vertical', shape: 'pill', label: 'paypal' }}
            createOrder={createOrder}
            onApprove={approve}
            onCancel={() => setMessage('ألغيت عملية PayPal. لم يتم خصم أي مبلغ.')}
            onError={() => setMessage('تعذّر إتمام الدفع عبر PayPal. لم يتم خصم أي مبلغ.')}
          />
        </div>

        {props.cardFieldsAvailable ? (
          <div className="flex flex-col gap-3 border-t border-border pt-5">
            <p className="text-sm font-semibold text-foreground">أو ادفع بالبطاقة عبر PayPal</p>
            <PayPalCardFieldsProvider
              createOrder={createOrder}
              onApprove={approve}
              onError={() => setMessage('تعذّر التحقق من البطاقة. راجع البيانات وحاول مجدداً.')}
              style={{
                input: { color: 'black', 'font-size': '16px' },
                '.invalid': { color: 'red' },
              }}
            >
              <PayPalCardFieldsForm className="flex flex-col gap-3 [&>div]:min-h-12 [&>div]:rounded-xl [&>div]:border [&>div]:border-border [&>div]:bg-card [&>div]:p-3" />
              <PayPalCardSubmit />
            </PayPalCardFieldsProvider>
          </div>
        ) : null}

        {message ? <Alert variant="danger" title="تعذّر إتمام الدفع">{message}</Alert> : null}
      </div>
    </PayPalScriptProvider>
  );
}

function PayPalCardSubmit() {
  const { cardFieldsForm } = usePayPalCardFields();
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!cardFieldsForm || busy) return;
    setBusy(true);
    try {
      await cardFieldsForm.submit();
    } catch {
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button type="button" block size="lg" disabled={!cardFieldsForm || busy} onClick={submit}>
      {busy ? <Spinner size="sm" /> : null}
      {busy ? 'جارٍ التحقق من البطاقة…' : 'ادفع بالبطاقة عبر PayPal'}
    </Button>
  );
}
