'use client';

import { useMutation } from '@tanstack/react-query';
import { AlertTriangle, CreditCard, ShoppingCart } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Button,
  EmptyState,
  Label,
  PhoneInput,
  RadioGroup,
  RadioGroupItem,
  Spinner,
} from '@/components/ui';
import {
  trackAddPaymentInfo,
  trackBeginCheckout,
  useTrackOnce,
} from '@/lib/analytics';
import {
  checkoutErrorCode,
  checkoutErrorMessage,
  createCheckout,
  isApiError,
  quoteLineForCartItem,
  type CartQuote,
  type CheckoutSession,
  type GatewayName,
  type ID,
} from '@/lib/api';
import { clientHttp } from '@/lib/api/http';
import { TABBY_COPY, tabbyRejectionMessage } from '@/lib/api/tabbyCopy';
import { CurrencySwitcher, useCurrency } from '@/lib/currency';
import { type CartItem, carryQuery, checkoutRegistration, hasOpenEnrolment, readAttribution, readLastTouchAttribution, useCart } from '@/lib/cart';
import { localeFromPath } from '@/lib/i18n/locale';
import { registrationFormCopy } from '@/lib/landing/copy';
import { isValidPhone } from '@/lib/landing/registration';
import { clearRegistrationAck, clearSignupPrefill, readRegistrationAck, readRegistrationAckKind, sessionStore } from '@/lib/landing/signupPrefill';
import { useMe } from '@/lib/session';
import { cn } from '@/lib/utils/cn';
import { AcceptedPayments } from './AcceptedPayments';
import { CheckoutAuthStep } from './CheckoutAuthStep';
import { checkoutRequestSignature } from './checkoutSignature';
import { CHECKOUT_GRID, OrderSummaryCard } from './OrderSummaryCard';
import { marksFor } from './paymentMarks';
import { PaymentMarkStrip } from './PaymentMarkStrip';
import { PayPalPaymentForm } from './PayPalPaymentForm';
import { rememberSession } from './session-store';
import { StripePaymentForm } from './StripePaymentForm';
import { trustedTabbyCheckoutUrl } from './tabbyCheckoutUrl';
import { trustedTapCheckoutUrl } from './tapCheckoutUrl';
import { TabbyAddressFields } from './TabbyAddressFields';
import type { TabbyReturn } from './tabbyReturn';
import { TabbyCheckoutCard } from './TabbySnippet';
import { marketPhone, marketPhoneStanding, tabbyDefaultCurrency, tabbyMarket, tabbyPreScoring, tabbyStoreFor, withTabbyStoreRules, type TabbyCurrency } from './tabbyStore';
import { addressValuesFrom, checkoutPhoneMissing, isTabbyGateway, tabbyAddressRequestFields } from './checkoutAddress';
import { useCartPreview, usePaymentGateways, useTabbyEligibility } from './usePayments';
import { openInWholeTab } from '@/lib/landing/embeddedPay';

const PHONE_SETTLE_MS = 600;

function useSettledValue<T>(value: T, scope: string): T {
  const [settled, setSettled] = useState({ scope, value });
  useEffect(() => {
    const timer = window.setTimeout(() => setSettled({ scope, value }), PHONE_SETTLE_MS);
    return () => window.clearTimeout(timer);
  }, [scope, value]);
  return settled.scope === scope ? settled.value : value;
}

interface CheckoutLock {
  session: CheckoutSession;
  items: CartItem[];
  couponCode: string | null;
  currency: string | null;
  gateway: GatewayName | null;
  quote: CartQuote | null;
}

export function CheckoutPanel({
  tabbyReturn,
  initialGateway = null,
  stacked = false,
  showCoupon = true,
}: {
  tabbyReturn: TabbyReturn | null;
  /** The method the visitor already picked (the landing page's pay step). */
  initialGateway?: GatewayName | null;
  /** One column, for a narrow slot such as a landing page's booking column. */
  stacked?: boolean;
  /** Landings have no coupons: hide the coupon field on their checkout step. */
  showCoupon?: boolean;
}) {
  const grid = stacked ? 'grid grid-cols-1 gap-6' : CHECKOUT_GRID;
  const { data: me, isPending: meLoading } = useMe();
  const cart = useCart();
  const locale = localeFromPath(usePathname());
  const tabbyCopy = TABBY_COPY[locale];
  const router = useRouter();

  const [chosenGateway, setGateway] = useState<GatewayName | null>(initialGateway);
  const [stripeSession, setStripeSession] = useState<CheckoutSession | null>(null);
  const [checkoutLock, setCheckoutLock] = useState<CheckoutLock | null>(null);
  const [strandedOrderId, setStrandedOrderId] = useState<string | null>(null);

  const [addressOverride, setAddressOverride] = useState<string | null>(null);
  const [cityOverride, setCityOverride] = useState<string | null>(null);
  const [postalCodeOverride, setPostalCodeOverride] = useState<string | null>(null);
  const savedAddress = addressValuesFrom(me);
  const addressValues = {
    address: addressOverride ?? savedAddress.address,
    city: cityOverride ?? savedAddress.city,
    postalCode: postalCodeOverride ?? savedAddress.postalCode,
  };

  const display = useCurrency();
  const currency = display.isConverted ? display.code : null;

  const signedIn = !!me;

  const [registrationAck] = useState(() => readRegistrationAck(sessionStore()));
  const [registrationKind] = useState(() => readRegistrationAckKind(sessionStore()));
  useEffect(() => clearRegistrationAck(sessionStore()), []);
  useEffect(() => {
    if (signedIn) clearSignupPrefill(sessionStore());
  }, [signedIn]);
  const openEnrolment = hasOpenEnrolment(cart.items);
  const ackCopy = registrationAck && registrationFormCopy('ar', openEnrolment && registrationKind === 'bootcamp', undefined, registrationKind).ack[registrationAck];
  const ackBanner = ackCopy && (
    <Alert variant="success" title={ackCopy.title}>
      {ackCopy.body}
    </Alert>
  );

  const gatewaysQuery = usePaymentGateways(signedIn);
  const allGateways = gatewaysQuery.data?.gateways ?? [];
  const preferredCurrency = tabbyDefaultCurrency({
    gateways: allGateways,
    phone: me?.phone,
    displayCurrency: display.code,
    currencyWasChosen: display.source === 'preference',
    pricedCurrencies: display.options.map((option) => option.code),
  });
  // The Tabby market adopt is a convenience, not the visitor's choice: it must
  // not pin display_currency in the cookie for a year.
  const adoptCurrency = display.setCurrencyTransient;
  useEffect(() => {
    if (preferredCurrency) adoptCurrency(preferredCurrency);
  }, [preferredCurrency, adoptCurrency]);

  const [phoneOverrides, setPhoneOverrides] = useState<Partial<Record<TabbyCurrency, string>>>({});
  const market = tabbyMarket(display.code);
  const listedGateways = withTabbyStoreRules(allGateways, display.code, tabbyCopy.methodLabel);
  const tabbyStore = tabbyStoreFor(listedGateways, display.code);
  const typedPhone = market ? phoneOverrides[market.currency] : undefined;
  const phoneValue = typedPhone ?? marketPhone(me?.phone, display.code);
  const checkoutPhone = marketPhone(phoneValue, display.code);
  const settledPhone = useSettledValue(
    checkoutPhone,
    typedPhone === undefined ? `${display.code}:saved:${me?.phone ?? ''}` : `${display.code}:typed`,
  );
  const phoneStanding = marketPhoneStanding(settledPhone, display.code);
  const eligibility = useTabbyEligibility(cart.items, cart.couponCode, {
    currency,
    gateway: tabbyStore?.name ?? null,
    phone: settledPhone,
    enabled: tabbyStore !== null && phoneStanding === 'local' && cart.isHydrated && checkoutLock === null,
  });
  const tabbyStanding = tabbyPreScoring(tabbyStore !== null, phoneStanding, eligibility.isLoading, eligibility.data);
  const tabbyNotice = tabbyStanding.checking
    ? tabbyCopy.checking
    : tabbyStanding.rejectionCode
      ? tabbyRejectionMessage(tabbyStanding.rejectionCode, locale) ?? tabbyCopy.rejections.tabby_not_available
      : tabbyStore && !tabbyStanding.offered
        ? tabbyCopy.phone.needed
        : null;
  const gateways = tabbyStanding.offered
    ? listedGateways
    : listedGateways.filter((method) => method.name !== tabbyStore?.name);
  const chosenTabbyStore = isTabbyGateway(chosenGateway)
    ? gateways.find((method) => isTabbyGateway(method.name))?.name
    : undefined;
  const offeredGateway = gateways.find((method) => method.name === chosenGateway)?.name;
  const derivedGateway = chosenTabbyStore ?? offeredGateway ?? gateways[0]?.name ?? null;

  const courseIds = cart.items.filter((item) => item.type === 'course').map((item) => item.id);
  const preview = useCartPreview(cart.items, cart.couponCode, {
    gateway: derivedGateway,
    currency,
    enabled: cart.isHydrated,
  });
  const quote = preview.data ?? null;
  const isPricing = preview.isFetching;

  const payableItems = cart.items.filter((item) => quoteLineForCartItem(quote, item)?.status === 'purchasable');
  const payableCourseIds: ID[] = payableItems.filter((item) => item.type === 'course').map((item) => item.id);
  const payableBundleIds: ID[] = payableItems.filter((item) => item.type === 'bundle').map((item) => item.id);
  const payableBootcampIds: ID[] = payableItems.filter((item) => item.type === 'bootcamp').map((item) => item.id);
  const hasPayableLines = payableItems.length > 0;
  const complimentaryQuote =
    !isPricing && quote?.charged.totalMinor === 0 && (quote?.purchasableCount ?? 0) > 0;
  const gateway = complimentaryQuote ? null : derivedGateway;
  const locked = checkoutLock !== null;
  const visiblePricing = !locked && isPricing;
  const visibleItems = checkoutLock?.items ?? cart.items;
  const hasBootcampItem = visibleItems.some((item) => item.type === 'bootcamp');
  const hasCourseItem = visibleItems.some((item) => item.type === 'course');
  const freeConfirmLabel = !hasBootcampItem
    ? 'تأكيد الحصول على الدورات مجاناً'
    : hasCourseItem
      ? 'تأكيد التسجيل مجاناً'
      : 'تأكيد التسجيل في المعسكر مجاناً';
  const visibleCouponCode = checkoutLock?.couponCode ?? cart.couponCode;
  const visibleQuote = checkoutLock?.quote ?? quote;
  const visibleGateway = checkoutLock?.gateway ?? gateway;
  const isComplimentary =
    !visiblePricing &&
    visibleQuote?.charged.totalMinor === 0 &&
    (visibleQuote?.purchasableCount ?? 0) > 0;
  const phoneFieldShown = market !== null && !isComplimentary;
  const phoneMissing =
    !meLoading && (phoneFieldShown ? !isValidPhone(checkoutPhone) : checkoutPhoneMissing(me, isComplimentary));
  const profilePhoneMissing = !phoneFieldShown && phoneMissing;

  const beginSignature = quote
    ? `${cart.items.map((item) => `${item.type}:${item.id}`).sort().join(',')}|${cart.couponCode ?? ''}|${quote.base.totalMinor}`
    : null;
  useTrackOnce(beginSignature, () => trackBeginCheckout(cart.items, quote));

  const paymentInfoSent = useRef<string | null>(null);
  const sendPaymentInfo = (method: GatewayName) => {
    if (!quote) return;
    const signature = `${method}|${quote.base.totalMinor}`;
    if (paymentInfoSent.current === signature) return;
    paymentInfoSent.current = signature;
    trackAddPaymentInfo(cart.items, quote, method);
  };

  const lastSentIds = useRef<string | null>(null);

  const pay = useMutation({
    mutationFn: async (): Promise<CheckoutSession> => {
      if (!complimentaryQuote && !gateway) throw new Error('no gateway');
      if (!hasPayableLines) throw new Error('nothing to buy');
      if (phoneMissing) throw new Error('phone required');
      if (gateway) sendPaymentInfo(gateway);

      const signature = checkoutRequestSignature({
        items: payableItems,
        gateway,
        couponCode: cart.couponCode,
        currency,
      });
      const previouslySent = lastSentIds.current;
      lastSentIds.current = signature;

      const send = (idempotencyKey: string) =>
        createCheckout(
          clientHttp,
          {
            courseIds: payableCourseIds,
            bundleIds: payableBundleIds,
            bootcampIds: payableBootcampIds,
            registrationLinks: payableItems.flatMap((item) => item.type !== 'bundle' && item.registrationLink ? [item.registrationLink] : []),
            gateway,
            couponCode: cart.couponCode,
            currency,
            attribution: readAttribution(),
            lastTouchAttribution: readLastTouchAttribution(),
            registration: checkoutRegistration(payableItems),
            ...tabbyAddressRequestFields(gateway, addressValues),
            ...(phoneFieldShown ? { phone: checkoutPhone } : {}),
            ...(isTabbyGateway(gateway) ? { locale } : {}),
          },
          idempotencyKey,
        );

      try {
        return await send(cart.getIdempotencyKey());
      } catch (error) {
        const code = checkoutErrorCode(error);

        const keyIsSpent =
          code === 'checkout_failed' ||
          (code === 'idempotency_key_reused' &&
            previouslySent !== null &&
            previouslySent !== signature);


        if (keyIsSpent) {
          cart.resetIdempotencyKey();
          return await send(cart.getIdempotencyKey());
        }

        if (code === 'idempotency_key_reused') {
          cart.resetIdempotencyKey();
          lastSentIds.current = null;
        }

        throw error;
      }
    },
  });

  function registerSession(session: CheckoutSession) {
    rememberSession(session);
    cart.resetIdempotencyKey();
    lastSentIds.current = null;
    setCheckoutLock({
      session,
      items: [...cart.items],
      couponCode: cart.couponCode,
      currency,
      gateway,
      quote,
    });
  }

  function finishOrder(session: CheckoutSession) {
    cart.clear();
    const orderPage = carryQuery(`/checkout/return?order=${encodeURIComponent(String(session.orderId))}`, window.location.search);
    // Paid inside a landing page's frame: the order page opens in the whole tab.
    if (!openInWholeTab(orderPage)) router.push(orderPage);
  }

  function redirectToHostedPayment(session: CheckoutSession) {
    if (!session.redirectUrl) throw new Error('missing hosted payment URL');
    const destination = new URL(session.redirectUrl);
    if (destination.protocol !== 'https:') throw new Error('unsafe hosted payment URL');
    if (session.provider === 'tap' && trustedTapCheckoutUrl(session.redirectUrl) === null) {
      throw new Error('unsafe Tap payment URL');
    }
    if (isTabbyGateway(session.provider) && trustedTabbyCheckoutUrl(session.redirectUrl) === null) {
      throw new Error('unsafe Tabby payment URL');
    }
    if (!isTabbyGateway(session.provider)) cart.clear();
    if (!openInWholeTab(destination.toString())) window.location.assign(destination.toString());
  }

  function finishApproved(session: CheckoutSession) {
    finishOrder(session);
  }

  async function beginCheckout() {
    const session = await pay.mutateAsync();
    registerSession(session);
    try {
      if (session.mode === 'redirect') {
        redirectToHostedPayment(session);
        return;
      }
      if (session.mode === 'none') {
        finishOrder(session);
        return;
      }
      if (session.provider !== 'stripe') {
        throw new Error('unsupported client payment session');
      }
      setStripeSession(session);
    } catch {
      setStrandedOrderId(String(session.orderId));
    }
  }

  function onPayClick() {
    setStrandedOrderId(null);
    void beginCheckout().catch(() => undefined);
  }

  if (!cart.isHydrated || meLoading) {
    return (
      <div className="flex flex-1 items-center justify-center py-20">
        <Spinner />
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <EmptyState
        icon={<ShoppingCart className="size-8" aria-hidden />}
        title="لا توجد دورات في سلّتك"
        description="أضف دورة إلى السلّة ثم عد لإتمام الدفع."
        action={
          <Button asChild>
            <Link href="/courses">تصفّح الدورات</Link>
          </Button>
        }
      />
    );
  }

  if (!signedIn) {
    return (
      <div className={grid}>
        <div className="flex min-w-0 flex-col gap-6">
          {ackBanner}
          <CheckoutAuthStep />
        </div>

        <OrderSummaryCard
          items={cart.items}
          quote={quote}
          courseIds={courseIds}
          couponCode={cart.couponCode}
          onApplyCoupon={(code) => cart.setCoupon(code)}
          onRemoveCoupon={() => cart.setCoupon(null)}
          showCoupon={showCoupon}
          isPricing={isPricing}
          status={
            preview.isError ? (
              <Alert variant="danger" title="تعذّر تسعير الطلب">
                {checkoutErrorMessage(preview.error)}
              </Alert>
            ) : (
              <Alert variant="info" title="سلّتك محفوظة">
                {openEnrolment
                  ? 'الأسعار والإجمالي تُحسب على الخادم. سلّتك محفوظة على هذا الجهاز — لن تفقدها أثناء تسجيل الدخول أو إنشاء الحساب.'
                  : 'الأسعار والإجمالي تُحسب على الخادم. سلّتك وكوبونك محفوظان على هذا الجهاز — لن تفقدهما أثناء تسجيل الدخول أو إنشاء الحساب.'}
              </Alert>
            )
          }
        >
          <Button asChild variant="ghost" block>
            <Link href="/cart">العودة إلى السلّة</Link>
          </Button>
        </OrderSummaryCard>
      </div>
    );
  }

  const selected = listedGateways.find((g) => g.name === visibleGateway) ?? null;
  const nothingToBuy =
    !!visibleQuote && !visiblePricing && !preview.isSettling && !locked && !hasPayableLines;
  const gatewaysUnavailable =
    !isComplimentary && !nothingToBuy && gatewaysQuery.isSuccess && listedGateways.length === 0;
  const showTabbyAddress =
    !locked && !isComplimentary && !nothingToBuy && !profilePhoneMissing && isTabbyGateway(gateway);
  const canPay =
    !!visibleQuote &&
    !visiblePricing &&
    !preview.isSettling &&
    hasPayableLines &&
    !locked &&
    !phoneMissing &&
    !pay.isPending &&
    (isComplimentary || !!gateway);

  const addressFieldErrors = {
    address: isApiError(pay.error) ? pay.error.fieldError('address') ?? undefined : undefined,
    city: isApiError(pay.error) ? pay.error.fieldError('city') ?? undefined : undefined,
    postalCode: isApiError(pay.error) ? pay.error.fieldError('postal_code') ?? undefined : undefined,
  };
  const serverPhoneError = isApiError(pay.error) ? pay.error.fieldError('phone') ?? undefined : undefined;
  const phoneTypedWrong =
    market !== null &&
    !isValidPhone(settledPhone) &&
    settledPhone.replace(/\D/g, '').length > market.diallingCode.length;
  const phoneError = serverPhoneError ?? (phoneTypedWrong ? tabbyCopy.phone.invalid : undefined);
  const fieldsOnScreen = [
    ...(showTabbyAddress ? ['address', 'city', 'postal_code'] : []),
    ...(phoneFieldShown ? ['phone'] : []),
  ];
  const fieldOnlyError =
    isApiError(pay.error) &&
    !!pay.error.fieldErrors &&
    Object.keys(pay.error.fieldErrors).length > 0 &&
    Object.keys(pay.error.fieldErrors).every((field) => fieldsOnScreen.includes(field));

  return (
    <div className={grid}>
      <section className="flex min-w-0 flex-col gap-6">
        {ackBanner}
        {tabbyReturn && !locked && (
          <Alert variant={tabbyReturn === 'failed' ? 'danger' : 'warning'} title={tabbyCopy.returns[tabbyReturn].title}>
            {tabbyCopy.returns[tabbyReturn].body}
          </Alert>
        )}
        <div className="flex flex-col gap-3">
          <h2 className="text-lg font-bold text-foreground">
            {isComplimentary ? 'تأكيد التسجيل' : 'وسيلة الدفع'}
          </h2>

          {isComplimentary ? (
            <Alert variant="success" title="سيتم تسجيلك في الدورات دون دفع">
              الكوبون خفّض إجمالي الطلب إلى صفر. سنؤكد التسجيل من الخادم مباشرةً، ولا تحتاج
              إلى إدخال بيانات دفع.
            </Alert>
          ) : nothingToBuy ? (
            <Alert variant="warning" title="لا توجد دورات قابلة للشراء في سلّتك">
              <span className="flex flex-col gap-3">
                <span>
                  كل دورة في سلّتك إمّا أنت مسجّل بها بالفعل، أو لم تعد متاحة، أو مجانية. راجع
                  السلّة وأزل ما لا يمكن شراؤه.
                </span>
                <span className="flex flex-wrap gap-2">
                  <Button asChild size="sm">
                    <Link href="/cart">العودة إلى السلّة</Link>
                  </Button>
                  <Button asChild size="sm" variant="outline">
                    <Link href="/courses">تصفّح الدورات</Link>
                  </Button>
                </span>
              </span>
            </Alert>
          ) : gatewaysQuery.isPending ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Spinner size="sm" /> جارٍ تحميل وسائل الدفع…
            </div>
          ) : gatewaysQuery.isError ? (
            <Alert variant="danger" title="تعذّر تحميل وسائل الدفع">
              {checkoutErrorMessage(gatewaysQuery.error)}
            </Alert>
          ) : gatewaysUnavailable ? (
            <Alert variant="warning" title="الدفع الإلكتروني غير متاح حالياً">
              <span className="flex flex-col gap-3">
                <span>
                  لا توجد وسيلة دفع مفعّلة على المنصة في الوقت الحالي، لذلك لا يمكن إتمام
                  الشراء الآن. سلّتك محفوظة، ويمكنك التواصل معنا لتفعيل الاشتراك يدوياً.
                </span>
                <span className="flex flex-wrap gap-2">
                  <Button asChild size="sm">
                    <Link href="/common-questions">تواصل معنا</Link>
                  </Button>
                  <Button asChild size="sm" variant="outline">
                    <Link href="/cart">العودة إلى السلّة</Link>
                  </Button>
                </span>
              </span>
            </Alert>
          ) : profilePhoneMissing ? (
            <Alert variant="warning" title="رقم الهاتف مطلوب لإتمام الدفع">
              <span className="flex flex-col gap-3">
                <span>
                  لا يمكن إتمام الدفع دون رقم هاتف مرتبط بحسابك. أضِف رقم هاتفك من إعدادات
                  الملف الشخصي ثم عُد لإتمام الطلب.
                </span>
                <span className="flex flex-wrap gap-2">
                  <Button asChild size="sm">
                    <Link href="/profile/settings">تحديث الملف الشخصي</Link>
                  </Button>
                  <Button asChild size="sm" variant="outline">
                    <Link href="/cart">العودة إلى السلّة</Link>
                  </Button>
                </span>
              </span>
            </Alert>
          ) : (
            <>
            {phoneFieldShown && market && !locked && (
              <div className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-4 text-start">
                <Label htmlFor="checkout-phone">{tabbyCopy.phone.label}</Label>
                <PhoneInput
                  key={market.country}
                  id="checkout-phone"
                  name="phone"
                  required
                  defaultCountry={market.country}
                  value={phoneValue}
                  placeholder={tabbyCopy.phone.label}
                  onChange={(phone) => setPhoneOverrides((current) => ({ ...current, [market.currency]: phone }))}
                />
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {tabbyStore ? `${tabbyCopy.phone.hint} ${tabbyCopy.phone.tabbyHints[market.currency]}` : tabbyCopy.phone.hint}
                </p>
                {phoneError && (
                  <p role="alert" className="text-xs font-medium text-danger">
                    {phoneError}
                  </p>
                )}
              </div>
            )}
            <RadioGroup
              value={gateway ?? ''}
              onValueChange={(value) => {
                if (locked) return;
                setGateway(value as GatewayName);
                sendPaymentInfo(value as GatewayName);
                setStripeSession(null);
              }}
              className="grid gap-3 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2"
            >
              {listedGateways.map((method) => {
                const isTabbyStore = method.name === tabbyStore?.name;
                const blocked = isTabbyStore && !tabbyStanding.offered;
                return (
                <label
                  key={method.name}
                  className={cn(
                    'flex cursor-pointer flex-col gap-3 rounded-xl border border-border bg-card p-4 text-start transition-colors',
                    'hover:border-border-hover hover:bg-surface-2',
                    'has-[:checked]:border-primary has-[:checked]:bg-card has-[:checked]:ring-1 has-[:checked]:ring-primary',
                    locked && 'cursor-not-allowed opacity-60',
                    blocked && 'cursor-not-allowed',
                  )}
                >
                  <span className={cn('flex items-start gap-3', blocked && 'opacity-60')}>
                    <RadioGroupItem
                      value={method.name}
                      id={`gateway-${method.name}`}
                      className="mt-0.5"
                      disabled={locked || blocked}
                    />
                    <span className="flex min-w-0 flex-1 flex-col gap-1">
                      <span className="font-semibold text-foreground">{method.label}</span>
                      {method.description && (
                        <span className="text-sm leading-relaxed text-muted-foreground">
                          {method.description}
                        </span>
                      )}
                    </span>
                  </span>

                  <PaymentMarkStrip marks={marksFor(method)} className={cn('ps-7', blocked && 'opacity-60')} />

                  {isTabbyGateway(method.name) && method.name === gateway && (
                    <TabbyCheckoutCard quote={visibleQuote} className="ps-7" />
                  )}

                  {isTabbyStore && tabbyNotice && !locked && (
                    <span
                      role="status"
                      className={cn(
                        'ps-7 text-xs leading-relaxed',
                        tabbyStanding.rejectionCode ? 'font-medium text-warning' : 'text-muted-foreground',
                      )}
                    >
                      {tabbyNotice}
                    </span>
                  )}

                  {currency && !method.currencies.includes(currency) && (
                    <span className="ps-7 text-xs leading-relaxed text-muted-foreground">
                      لا تدعم هذه الوسيلة الدفع بعملة {currency}؛ سيتم الخصم بعملة أخرى
                      يحدّدها الخادم.
                    </span>
                  )}
                  {method.mode === 'test' && (
                    <span className="ps-7 text-xs font-semibold text-warning">
                      وضع اختبار — لا يتم تحصيل أي مبلغ فعلي.
                    </span>
                  )}
                </label>
                );
              })}
            </RadioGroup>
            </>
          )}

          {locked && !isComplimentary && (
            <Alert variant="info" title="تم تثبيت تفاصيل الطلب">
              {hasOpenEnrolment(visibleItems)
                ? 'لا يمكن تغيير العملة أو وسيلة الدفع أثناء إتمام هذه العملية. أكمِل الدفع أو ارجع إلى الطلب لاحقاً للتحقق من حالته.'
                : 'لا يمكن تغيير الكوبون أو العملة أو وسيلة الدفع أثناء إتمام هذه العملية. أكمِل الدفع أو ارجع إلى الطلب لاحقاً للتحقق من حالته.'}
            </Alert>
          )}

          {showTabbyAddress && (
            <TabbyAddressFields
              values={addressValues}
              errors={addressFieldErrors}
              disabled={pay.isPending}
              onChange={(field, value) => {
                if (field === 'address') setAddressOverride(value);
                else if (field === 'city') setCityOverride(value);
                else setPostalCodeOverride(value);
              }}
            />
          )}

          {!isComplimentary && !nothingToBuy && !profilePhoneMissing && selected?.name === 'stripe' && visibleQuote ? (
            stripeSession ? (
              <StripePaymentForm
                session={stripeSession}
                onApproved={() => finishApproved(stripeSession)}
              />
            ) : (
              <Button
                type="button"
                block
                size="lg"
                disabled={!canPay}
                onClick={onPayClick}
              >
                {pay.isPending ? <Spinner size="sm" /> : <CreditCard className="size-4" aria-hidden />}
                <span>{pay.isPending ? 'جارٍ تجهيز نموذج الدفع…' : 'متابعة الدفع بالبطاقة'}</span>
              </Button>
            )
          ) : null}

          {!isComplimentary && !nothingToBuy && !phoneMissing && selected?.name === 'paypal' && visibleQuote ? (
            typeof selected.config.client_id === 'string' && selected.config.client_id ? (
              <PayPalPaymentForm
                clientId={selected.config.client_id}
                currency={visibleQuote.charged.currency}
                cardFieldsAvailable={selected.config.card_fields_available === true}
                createSession={() => pay.mutateAsync()}
                onSessionCreated={registerSession}
                onApproved={finishApproved}
              />
            ) : (
              <Alert variant="danger" title="تعذّر تحميل PayPal">
                لم يرسل الخادم معرّف PayPal العام المطلوب. لم يتم خصم أي مبلغ.
              </Alert>
            )
          ) : null}
        </div>

        {!locked && !isComplimentary && (
          <div className="flex flex-col gap-2">
            <CurrencySwitcher id="checkout-currency" className="w-full" />
            <p className="text-xs text-muted-foreground">
              العملة المعروضة للاطّلاع فقط؛ العملة التي سيتم الخصم بها يحدّدها الخادم وتظهر في
              الملخّص.
            </p>
          </div>
        )}

      </section>

      <OrderSummaryCard
        items={visibleItems}
        quote={visibleQuote}
        courseIds={visibleItems.filter((item) => item.type === 'course').map((item) => item.id)}
        couponCode={visibleCouponCode}
        onApplyCoupon={(code) => {
          if (!locked) cart.setCoupon(code);
        }}
        onRemoveCoupon={() => {
          if (!locked) cart.setCoupon(null);
        }}
        couponDisabled={pay.isPending || locked}
        showCoupon={showCoupon}
        isPricing={visiblePricing}
        status={
          <>
            {!locked && preview.isError ? (
              <Alert variant="danger" title="تعذّر تسعير الطلب">
                {checkoutErrorMessage(preview.error)}
              </Alert>
            ) : null}

            {visibleQuote?.charged.currencySubstituted && (
              <Alert variant="warning" title="سيتم الخصم بعملة مختلفة">
                <span className="flex items-start gap-2">
                  <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
                  <span>
                    {selected?.label ?? 'وسيلة الدفع المختارة'} لا تقبل الدفع بعملة{' '}
                    {visibleQuote.charged.requestedCurrency}، لذلك سيتم الخصم بعملة{' '}
                    {visibleQuote.charged.currency} بقيمة {visibleQuote.charged.totalFormatted}. المبلغ نفسه
                    لم يتغيّر.
                  </span>
                </span>
              </Alert>
            )}
          </>
        }
      >
        <div className="flex flex-col gap-2">
          {pay.isError && !fieldOnlyError && (
            <Alert variant="danger" title="تعذّر إتمام الطلب">
              {tabbyRejectionMessage(isApiError(pay.error) ? pay.error.code : null, locale) ?? checkoutErrorMessage(pay.error)}
            </Alert>
          )}

          {strandedOrderId && (
            <Alert variant="danger" title="تعذّر تحويلك إلى صفحة الدفع">
              <span className="flex flex-col gap-3">
                <span>
                  تم إنشاء طلبك ولم يتم خصم أي مبلغ. تابع حالة الطلب من صفحته، أو تواصل معنا
                  إن بقي معلّقاً.
                </span>
                <span className="flex flex-wrap gap-2">
                  <Button asChild size="sm">
                    <Link href={`/checkout/success?order=${encodeURIComponent(strandedOrderId)}`}>
                      متابعة حالة الطلب
                    </Link>
                  </Button>
                  <Button asChild size="sm" variant="outline">
                    <Link href="/common-questions">تواصل معنا</Link>
                  </Button>
                </span>
              </span>
            </Alert>
          )}

          {isComplimentary ? (
            <Button
              type="button"
              block
              size="lg"
              className="rounded-full"
              disabled={!canPay}
              aria-busy={pay.isPending}
              onClick={onPayClick}
            >
              {pay.isPending ? <Spinner size="sm" /> : <CreditCard className="size-4" aria-hidden />}
              <span>{pay.isPending ? 'جارٍ تأكيد التسجيل…' : freeConfirmLabel}</span>
            </Button>
          ) : gatewaysUnavailable ? (
            <p className="text-sm text-muted-foreground">
              سيظهر زر الدفع فور تفعيل وسيلة دفع على المنصة.
            </p>
          ) : profilePhoneMissing || selected?.name === 'stripe' || selected?.name === 'paypal' ? null : (
            <Button
              type="button"
              block
              size="lg"
              className="rounded-full"
              disabled={!canPay}
              aria-busy={pay.isPending}
              onClick={onPayClick}
            >
              {pay.isPending ? (
                <Spinner size="sm" />
              ) : (
                <CreditCard className="size-4" aria-hidden />
              )}
              <span>
                {pay.isPending
                  ? 'جارٍ إنشاء الطلب…'
                  : visibleQuote
                    ? selected?.name === 'tap'
                      ? `الانتقال إلى الدفع الآمن — ${visibleQuote.charged.totalFormatted}`
                      : `ادفع ${visibleQuote.charged.totalFormatted}`
                    : 'ادفع'}
              </span>
            </Button>
          )}

          {!isComplimentary && <AcceptedPayments className="justify-center" />}

          <p className="text-xs text-muted-foreground">
            {isComplimentary
              ? 'سيتم تفعيل التسجيل بعد أن يؤكد الخادم صحة الكوبون والطلب.'
              : 'يتم تفعيل التسجيل في الدورات بعد تأكيد بوّابة الدفع للعملية، وليس بمجرّد عودتك إلى الموقع.'}
          </p>

          <Button asChild variant="ghost" block>
            <Link href="/cart">العودة إلى السلّة</Link>
          </Button>
        </div>
      </OrderSummaryCard>
    </div>
  );
}
