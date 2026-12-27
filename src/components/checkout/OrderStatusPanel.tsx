'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Clock, RefreshCw, XCircle } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { registrationStatusLabel } from '@/components/bootcamps/registrationStatus';
import { Alert, Button, EmptyState, Spinner } from '@/components/ui';
import { trackPurchase } from '@/lib/analytics';
import { checkoutErrorMessage, refreshPaidOrder } from '@/lib/api';
import { clientHttp } from '@/lib/api/http';
import { orderStatusDisplay } from '@/lib/api/order-status';
import { TABBY_COPY } from '@/lib/api/tabbyCopy';
import { localeFromPath } from '@/lib/i18n/locale';
import { clearLandingPay, readLandingPay, readLandingPayPath, type LandingPayOutcome } from '@/lib/landing/payOnPage';
import { formatStartDate } from '@/lib/landing/registration';
import { itemsLeftAfterOrder, useCart } from '@/lib/cart';
import { paidAppReturnPath } from '@/lib/cart/app-return';
import { trackMetaPurchase } from '@/lib/metaPixel/track';
import { readSession, subscribeSession, type RememberedSession } from './session-store';
import { isTabbyGateway } from './checkoutAddress';
import { paymentMethodName } from './tabbyStore';
import { isSettled, paymentKeys, useOrderPoll } from './usePayments';

export function OrderStatusPanel({
  orderId,
  openedFromApp = false,
}: {
  orderId: string | null;
  openedFromApp?: boolean;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const cart = useCart();
  const locale = localeFromPath(usePathname());
  const poll = useOrderPoll(orderId);
  const order = poll.data ?? null;
  const remembered = useSyncExternalStore(
    subscribeSession,
    () => readSession(orderId),
    () => null as RememberedSession | null,
  );
  const complimentary = remembered?.paymentRequired === false;

  // Paid on a landing page (pilot): read once, then forget, so a later order shows the usual copy.
  // The order loads on the client only (the server renders the spinner), so this cannot mismatch.
  const [landingPay] = useState<LandingPayOutcome | null>(readLandingPay);
  const [landingPath] = useState<string | null>(readLandingPayPath);
  const orderGrantsAccess = poll.data?.grantsAccess === true;
  useEffect(() => {
    if (orderGrantsAccess) clearLandingPay();
  }, [orderGrantsAccess]);

  const refreshedOnce = useRef(false);
  const refresh = useMutation({
    mutationFn: () => refreshPaidOrder(clientHttp, orderId as string),
    onSuccess: (fresh) => {
      queryClient.setQueryData(paymentKeys.order(orderId as string), fresh);
    },
  });
  const refreshMutate = refresh.mutate;
  useEffect(() => {
    if (!orderId || refreshedOnce.current) return;
    refreshedOnce.current = true;
    refreshMutate();
  }, [orderId, refreshMutate]);

  const paidOrder = poll.data ?? null;
  useEffect(() => {
    if (paidOrder) trackPurchase(paidOrder);
  }, [paidOrder]);
  useEffect(() => {
    if (paidOrder) trackMetaPurchase(paidOrder);
  }, [paidOrder]);

  const clearCart = cart.clear;
  const resetIdempotencyKey = cart.resetIdempotencyKey;
  const paidAtTabby = isTabbyGateway(remembered?.provider);
  useEffect(() => {
    if (!remembered || paidAtTabby || !paidOrder?.grantsAccess) return;
    resetIdempotencyKey();
    clearCart();
  }, [remembered, paidAtTabby, paidOrder?.grantsAccess, clearCart, resetIdempotencyKey]);

  const { removeItem, items: cartItems, isHydrated: cartReady } = cart;
  const releasedPaidItems = useRef(false);
  useEffect(() => {
    if (releasedPaidItems.current || !cartReady || !paidAtTabby || !paidOrder?.grantsAccess) return;
    releasedPaidItems.current = true;
    const remaining = itemsLeftAfterOrder(cartItems, paidOrder.items);
    resetIdempotencyKey();
    if (remaining.length === 0) clearCart();
    else for (const item of cartItems) if (!remaining.includes(item)) removeItem(item.type, item.id);
  }, [paidAtTabby, paidOrder, cartItems, cartReady, clearCart, removeItem, resetIdempotencyKey]);

  const appReturnPath = paidAppReturnPath(openedFromApp, poll.isError ? null : order);
  useEffect(() => {
    if (appReturnPath && cartReady) router.replace(appReturnPath);
  }, [appReturnPath, cartReady, router]);

  if (!orderId) {
    return (
      <EmptyState
        title="لا يوجد طلب لعرضه"
        description="لم يصل رقم الطلب في الرابط. يمكنك متابعة طلباتك من صفحة الطلبات."
        action={
          <Button asChild>
            <Link href="/profile/orders">طلباتي</Link>
          </Button>
        }
      />
    );
  }

  if (poll.isPending) {
    return (
      <div className="flex flex-col items-center gap-3 py-20">
        <Spinner />
        <p className="text-sm text-muted-foreground">جارٍ التحقّق من حالة الطلب…</p>
      </div>
    );
  }

  if (poll.isError || !order) {
    return (
      <EmptyState
        icon={<XCircle className="size-8" aria-hidden />}
        title="تعذّر العثور على الطلب"
        description={checkoutErrorMessage(poll.error)}
        action={
          <Button asChild>
            <Link href="/profile/orders">طلباتي</Link>
          </Button>
        }
      />
    );
  }

  const paid = order.grantsAccess;
  const failed = order.status === 'failed' || order.status === 'cancelled';
  const enrolments = order.items.flatMap((item) => (item.snapshot?.enrolmentStartDate ? [{ title: item.title, startDate: item.snapshot.enrolmentStartDate }] : []));
  const enrolment = enrolments.length === order.items.length ? enrolments[0] : undefined;
  const waiting = !isSettled(order);
  // A bootcamp bought on its landing page: customer service takes it from here.
  const serviceCalls = paid && landingPay === 'bootcamp' && order.items.some((item) => item.bootcampId);
  const setupEmailSent = paid && landingPay === 'course-new' && order.items.some((item) => item.courseId);
  // A payment from a landing page that did not go through: send the buyer back to try again.
  const retryOnLanding = failed && landingPay !== null && landingPath !== null;

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <header className="flex flex-col items-center gap-3 text-center">
        <span
          className={
            paid
              ? 'flex size-16 items-center justify-center rounded-full bg-success-subtle'
              : failed
                ? 'flex size-16 items-center justify-center rounded-full bg-danger-subtle'
                : 'flex size-16 items-center justify-center rounded-full bg-surface-2'
          }
        >
          {paid ? (
            <CheckCircle2 className="size-8 text-success" aria-hidden />
          ) : failed ? (
            <XCircle className="size-8 text-danger" aria-hidden />
          ) : (
            <Clock className="size-8 text-muted-foreground" aria-hidden />
          )}
        </span>
        <h1 className="text-2xl font-bold text-foreground">
          {serviceCalls
            ? 'تم الدفع بنجاح'
            : paid
            ? complimentary
              ? 'تم تسجيلك في الدورات مجاناً'
              : enrolment
                ? 'تم تأكيد تسجيلك في المعسكر'
                : 'تم تأكيد تسجيلك في الدورات'
            : failed
              ? 'لم يكتمل الدفع'
              : 'بانتظار تأكيد بوّابة الدفع'}
        </h1>
        <p className="text-sm text-muted-foreground">
          {serviceCalls
            ? 'شكرًا لك! وصلنا دفعك وحجزنا مقعدك، وسيتواصل معك فريق خدمة العملاء قريبًا لتأكيد التفاصيل.'
            : paid
            ? complimentary
              ? 'تم تفعيل وصولك باستخدام كود الخصم، وستجد الدورات الآن في «دوراتي».'
              : enrolment
                ? `تم استلام الدفع وتأكيد اشتراكك في ${enrolment.title}، وموعد بدايتك ${formatStartDate(enrolment.startDate)}. ستجد المعسكر الآن في «معسكراتي».`
                : 'تم تفعيل وصولك إلى الدورات، وستجدها الآن في «دوراتي».'
            : failed
              ? 'لم يتم خصم أي مبلغ. يمكنك المحاولة مجدداً.'
              : 'أنشأنا طلبك، وننتظر تأكيد بوّابة الدفع. التسجيل يتم بعد وصول التأكيد إلى الخادم — قد يستغرق ذلك دقيقة.'}
        </p>
        {setupEmailSent && (
          <p className="text-sm text-muted-foreground">
            أرسلنا إلى بريدك رابطًا تختار منه كلمة المرور، لتدخل إلى دوراتك لاحقًا من أي جهاز.
          </p>
        )}
      </header>

      <dl className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-5 text-sm">
        <Row label="رقم الطلب">#{order.id}</Row>
        <Row label="الحالة">{orderStatusDisplay(order.status).label}</Row>
        <Row label="الإجمالي">{order.totalFormatted}</Row>
        {order.paymentMethodTitle && (
          <Row label="وسيلة الدفع">{paymentMethodName(order.gateway, order.paymentMethodTitle, TABBY_COPY[locale].methodLabel)}</Row>
        )}
      </dl>

      {order.items.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-base font-bold text-foreground">{order.items.some((item) => item.bootcampId) ? 'الدورات والمعسكرات' : 'الدورات'}</h2>
          <ul className="flex flex-col gap-2">
            {order.items.map((item) => (
              <li
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-xl border border-border bg-card px-4 py-3 text-sm"
              >
                <span className="min-w-0 flex-1 basis-full sm:basis-0 sm:truncate">{item.title}</span>
                {item.bootcampRegistration && <span className="text-xs text-muted-foreground">{registrationStatusLabel(item.bootcampRegistration.status, item.bootcampRegistration.pendingReason)}</span>}
                {paid && item.courseId && (
                  <Button asChild size="sm" variant="outline">
                    <Link href={`/learn/${encodeURIComponent(item.courseId)}`}>
                      ابدأ التعلّم
                    </Link>
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {waiting && (
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            {poll.isFetching || refresh.isPending ? <Spinner size="sm" /> : null}
            <span>
              {poll.pollsExhausted
                ? 'لم يصل التأكيد بعد. لن نغلق الطلب من جانبنا — تحقّق مجدداً بعد قليل أو تواصل معنا.'
                : 'نتحقّق من الحالة تلقائياً…'}
            </span>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={() => refresh.mutate()}
            disabled={refresh.isPending}
            className="max-md:h-11"
          >
            <RefreshCw className="size-4" aria-hidden />
            تحقّق من الحالة الآن
          </Button>
          {refresh.isError && (
            <Alert variant="danger" title="تعذّر التحقّق">
              {checkoutErrorMessage(refresh.error)}
            </Alert>
          )}
          {remembered?.environment === 'test' && remembered.simulate && (
            <SimulatePayment
              simulate={remembered.simulate}
              onDone={() => refresh.mutate()}
            />
          )}
        </div>
      )}

      {retryOnLanding && (
        <div className="flex flex-col items-center gap-2 text-center">
          <Button asChild size="lg" className="max-sm:w-full">
            <Link href={`${landingPath}#register`}>حاول الدفع مرة أخرى</Link>
          </Button>
          <p className="text-sm text-muted-foreground">بياناتك محفوظة. ولو احتجت مساعدة، كلّمنا على واتساب من الزر أسفل الصفحة.</p>
        </div>
      )}

      {!serviceCalls && !retryOnLanding && (
      <div className="flex flex-wrap justify-center gap-3 max-sm:[&>a]:h-11 max-sm:[&>a]:flex-1">
        <Button asChild variant={paid ? 'primary' : 'outline'}>
          {enrolment ? <Link href="/profile/bootcamps">معسكراتي</Link> : <Link href="/profile/courses">دوراتي</Link>}
        </Button>
        <Button asChild variant="outline">
          <Link href={`/profile/orders/${encodeURIComponent(order.id)}`}>تفاصيل الطلب</Link>
        </Button>
        {failed && (
          <Button asChild className="max-sm:basis-full">
            <Link href="/courses">تصفّح الدورات</Link>
          </Button>
        )}
      </div>
      )}
    </div>
  );
}

function SimulatePayment({
  simulate,
  onDone,
}: {
  simulate: { path: string; headers: Record<string, string>; body: unknown };
  onDone: () => void;
}) {
  const fire = useMutation({
    mutationFn: () =>
      clientHttp<unknown>('POST', simulate.path, {
        body: simulate.body,
        headers: simulate.headers,
      }),
    onSuccess: onDone,
  });

  return (
    <div className="flex flex-col gap-2 rounded-xl border border-warning/40 bg-warning-subtle p-4 text-sm">
      <p className="font-semibold">وضع الاختبار</p>
      <p className="text-muted-foreground">
        بوّابة محاكاة بلا شبكة. الزر التالي يرسل إشعار البوّابة إلى الخادم بنفس المسار الموقّع
        الذي تستخدمه البوّابات الحقيقية؛ الخادم وحده هو من يعتمد الدفع ويفعّل التسجيل.
      </p>
      <Button type="button" variant="outline" onClick={() => fire.mutate()} disabled={fire.isPending}>
        {fire.isPending ? <Spinner size="sm" /> : null}
        <span>محاكاة تأكيد الدفع</span>
      </Button>
      {fire.isError && (
        <p className="text-danger">{checkoutErrorMessage(fire.error)}</p>
      )}
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-semibold text-foreground">{children}</dd>
    </div>
  );
}
