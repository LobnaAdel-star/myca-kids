'use client';

import { Calendar, Check, Laptop, ShieldCheck, Users } from 'lucide-react';
import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { AcceptedPayments } from '@/components/checkout/AcceptedPayments';
import { TabbyPricePromo } from '@/components/checkout/TabbySnippet';
import { Spinner } from '@/components/ui';
import { useCart } from '@/lib/cart';
import { ApproximatePriceNote, Price } from '@/lib/currency';
import {
  createRegistrationEventId,
  trackLandingRegistrationSuccess,
} from '@/lib/kids/landing-tracking';
import { telecomLandingMessages as m } from '@/lib/kids/messages/telecom-landing';
import { telecomLeadRequestSchema } from '@/lib/kids/telecom-lead';
import { nextIncompleteStation, type StationNumber } from '@/lib/kids/telecom-landing';
import { rememberLandingPay } from '@/lib/landing/payOnPage';
import { splitName } from '@/lib/landing/registration';
import { sessionStore, writeSignupPrefill } from '@/lib/landing/signupPrefill';
import type { TelecomCheckoutRegistrant } from './TelecomCheckoutStep';
import { DEFAULT_TELECOM_COURSE_OFFER, type TelecomCourseOffer } from './TelecomCourseOffer';
import {
  CalloutRobotIllustration,
  FamilyRobotIllustration,
  HeadingSparkles,
} from './TelecomIllustrations';

const TelecomCheckoutStep = dynamic(
  () => import('./TelecomCheckoutStep').then((mod) => mod.TelecomCheckoutStep),
  {
    ssr: false,
    loading: () => (
      <div className="flex min-h-[220px] items-center justify-center">
        <Spinner size="md" />
      </div>
    ),
  },
);

export interface CalloutBannerProps {
  completedStations: ReadonlySet<StationNumber>;
  onGoToStation: (station: StationNumber) => void;
  onGoToRegistration: () => void;
}

export function CalloutBanner({
  completedStations,
  onGoToStation,
  onGoToRegistration,
}: CalloutBannerProps) {
  const nextStation = nextIncompleteStation(completedStations);
  const allDone = nextStation === null;

  return (
    <section className="kids-frame mt-8 lg:mt-12">
      <div className="mx-auto flex max-w-3xl flex-col-reverse items-center justify-between gap-6 rounded-[var(--radius-3xl)] bg-[var(--telecom-callout-bg)] px-6 py-8 md:flex-row md:px-10">
        <div className="flex flex-col items-center gap-3 text-center md:items-start md:text-start">
          <h2 className="text-2xl font-extrabold text-[var(--neutral-950)] md:text-3xl">
            {allDone ? m.callout.completedTitle : m.callout.pendingTitle}
          </h2>
          <p className="text-sm leading-relaxed text-[var(--neutral-700)] md:text-base">
            {allDone ? m.callout.completedBody : m.callout.pendingBody}
          </p>
          <button
            type="button"
            onClick={() => (allDone ? onGoToRegistration() : onGoToStation(nextStation))}
            className="telecom-btn-sky mt-2 min-h-[44px] px-7 text-sm shadow-sm"
          >
            {allDone ? m.callout.registerNow : m.callout.goToStation(nextStation)}
          </button>
        </div>

        <CalloutRobotIllustration />
      </div>
    </section>
  );
}

export interface EnrollmentSectionProps {
  onGoToRegistration: () => void;
}

const ENROLLMENT_ICONS = {
  age: Users,
  method: Laptop,
  schedule: Calendar,
} as const;

export function EnrollmentSection({ onGoToRegistration }: EnrollmentSectionProps) {
  return (
    <section id="plan-details" className="kids-frame kids-frame--wide py-12 lg:py-16">
      <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-12">
        <div className="flex flex-col items-start gap-5">
          <h2 className="text-[length:var(--font-size-h2)] font-extrabold text-[var(--neutral-950)]">
            {m.enrollment.title}
          </h2>

          <div className="telecom-card w-full divide-y divide-[var(--neutral-100)]">
            {m.enrollment.rows.map((row) => {
              const Icon = ENROLLMENT_ICONS[row.id];
              return (
                <div key={row.id} className="flex items-center justify-between gap-4 px-5 py-4">
                  <span className="inline-flex items-center gap-3 text-sm font-bold text-[var(--neutral-950)]">
                    <Icon aria-hidden="true" className="size-5 shrink-0 text-[var(--brand-600)]" />
                    {row.label}
                  </span>
                  <span className="text-sm font-medium text-muted-foreground">{row.value}</span>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onGoToRegistration}
            className="telecom-btn-yellow min-h-[48px] px-8 text-sm"
          >
            {m.enrollment.cta}
          </button>

          <p className="max-w-lg text-xs leading-relaxed text-muted-foreground">
            {m.enrollment.disclaimer}
          </p>
        </div>

        <div className="w-full">
          <FamilyRobotIllustration />
        </div>
      </div>
    </section>
  );
}

interface FieldErrors {
  parentName?: string;
  email?: string;
  phone?: string;
  childName?: string;
  childAge?: string;
  consent?: string;
}

export interface RegistrationSectionProps {
  course?: TelecomCourseOffer;
}

function readUtmParams(): { utmSource: string; utmMedium: string; utmCampaign: string } {
  if (typeof window === 'undefined') {
    return { utmSource: '', utmMedium: '', utmCampaign: '' };
  }
  const params = new URLSearchParams(window.location.search);
  return {
    utmSource: params.get('utm_source') ?? '',
    utmMedium: params.get('utm_medium') ?? '',
    utmCampaign: params.get('utm_campaign') ?? '',
  };
}

export function RegistrationSection({ course = DEFAULT_TELECOM_COURSE_OFFER }: RegistrationSectionProps) {
  const pathname = usePathname() || '/kids/landing/telecom';
  const cart = useCart();

  const [step, setStep] = useState<'form' | 'checkout'>('form');
  const [parentName, setParentName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [childName, setChildName] = useState('');
  const [childAge, setChildAge] = useState<number | null>(null);
  const [consent, setConsent] = useState(true);
  const [website, setWebsite] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [registrant, setRegistrant] = useState<TelecomCheckoutRegistrant | null>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors: FieldErrors = {};

    const trimmedName = parentName.trim();
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedPhone = phone.trim();
    const trimmedChild = childName.trim();

    if (trimmedName.length < 2) nextErrors.parentName = m.registration.errors.parentName;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmedEmail)) nextErrors.email = m.registration.errors.email;
    if (!/^[+\d][\d\s-]{6,20}$/.test(trimmedPhone)) nextErrors.phone = m.registration.errors.phone;
    if (trimmedChild.length < 2) nextErrors.childName = m.registration.errors.childName;
    if (!childAge || childAge < 6 || childAge > 12) nextErrors.childAge = m.registration.errors.childAge;
    if (!consent) nextErrors.consent = m.registration.errors.consent;

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    const utm = readUtmParams();
    const payload = {
      parentName: trimmedName,
      email: trimmedEmail,
      phone: trimmedPhone,
      childName: trimmedChild,
      childAge: childAge ?? 8,
      courseSlug: course.slug,
      courseTitle: course.title,
      contactConsent: consent,
      landingPage: pathname,
      utmSource: utm.utmSource,
      utmMedium: utm.utmMedium,
      utmCampaign: utm.utmCampaign,
      website,
    };

    const parsed = telecomLeadRequestSchema.safeParse(payload);
    if (!parsed.success) {
      setErrors({ phone: m.registration.errors.phone });
      return;
    }

    setErrors({});
    setSubmitting(true);

    let eventId = createRegistrationEventId();
    try {
      const response = await fetch('/api/kids/telecom-lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed.data),
      });
      if (response.ok) {
        const result = (await response.json().catch(() => null)) as { submissionId?: string } | null;
        if (result?.submissionId) eventId = result.submissionId;
      }
    } catch {
      // Non-blocking: registration proceeds to checkout even if sheet sync is deferred.
    }

    trackLandingRegistrationSuccess({
      id: eventId,
      courseSlug: course.slug,
      courseName: course.title,
    });

    const { firstName, lastName } = splitName(trimmedName);
    writeSignupPrefill(sessionStore(), {
      firstName,
      lastName: lastName ?? '',
      email: trimmedEmail,
      phone: trimmedPhone,
    });
    rememberLandingPay('course');

    if (course.id) {
      cart.addItem({
        type: 'course',
        id: course.id,
        slug: course.slug,
        title: course.title,
        thumbnailUrl: course.thumbnailUrl,
      });
    }

    setRegistrant({
      parentName: trimmedName,
      email: trimmedEmail,
      phone: trimmedPhone,
    });
    setSubmitting(false);
    setStep('checkout');
  };

  return (
    <section id="register" className="kids-frame kids-frame--wide scroll-mt-24 pb-14 pt-6 lg:pb-20">
      <div className="mb-8 flex flex-col items-center gap-2 text-center">
        <HeadingSparkles>
          <h2 className="text-[length:var(--font-size-h2)] font-extrabold text-[var(--neutral-950)]">
            {m.registration.title}
          </h2>
        </HeadingSparkles>
        <p className="text-sm text-muted-foreground md:text-base">{m.registration.subtitle}</p>
      </div>

      <div className="telecom-card mx-auto grid max-w-6xl overflow-hidden lg:grid-cols-[1.45fr_1fr]">
        <div className="flex flex-col gap-5 p-6 md:p-8">
          <div className="grid grid-cols-2 gap-2 rounded-2xl bg-[var(--neutral-100)] p-1.5">
            <button
              type="button"
              onClick={() => setStep('form')}
              className={
                step === 'form'
                  ? 'min-h-[42px] rounded-xl bg-card px-3 text-xs font-extrabold text-[var(--brand-800)] shadow-xs sm:text-sm'
                  : 'min-h-[42px] rounded-xl px-3 text-xs font-bold text-muted-foreground hover:text-foreground sm:text-sm'
              }
            >
              {m.registration.stepOneTab}
            </button>
            <button
              type="button"
              disabled={!registrant}
              onClick={() => {
                if (registrant) setStep('checkout');
              }}
              className={
                step === 'checkout'
                  ? 'min-h-[42px] rounded-xl bg-card px-3 text-xs font-extrabold text-[var(--brand-800)] shadow-xs sm:text-sm'
                  : 'min-h-[42px] rounded-xl px-3 text-xs font-bold text-muted-foreground disabled:opacity-50 sm:text-sm'
              }
            >
              {m.registration.stepTwoTab}
            </button>
          </div>

          {step === 'checkout' && registrant ? (
            <TelecomCheckoutStep
              registrant={registrant}
              onEditDetails={() => setStep('form')}
            />
          ) : (
            <form onSubmit={(event) => void handleSubmit(event)} noValidate className="flex flex-col gap-5">
              <input
                type="text"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                value={website}
                onChange={(event) => setWebsite(event.target.value)}
                className="hidden"
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="telecom-parent-name" className="text-sm font-bold text-[var(--neutral-950)]">
                    {m.registration.parentNameLabel}
                  </label>
                  <input
                    id="telecom-parent-name"
                    type="text"
                    autoComplete="name"
                    value={parentName}
                    onChange={(event) => setParentName(event.target.value)}
                    placeholder={m.registration.parentNamePlaceholder}
                    aria-invalid={Boolean(errors.parentName)}
                    className="min-h-[46px] rounded-full border border-[var(--neutral-300)] bg-card px-4 text-sm text-[var(--neutral-950)] focus:border-[var(--brand-600)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-200)]"
                  />
                  {errors.parentName && (
                    <span className="text-xs font-bold text-[var(--danger-700)]">{errors.parentName}</span>
                  )}
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="telecom-email" className="text-sm font-bold text-[var(--neutral-950)]">
                    {m.registration.emailLabel}
                  </label>
                  <input
                    id="telecom-email"
                    type="email"
                    inputMode="email"
                    autoComplete="email"
                    dir="ltr"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder={m.registration.emailPlaceholder}
                    aria-invalid={Boolean(errors.email)}
                    className="min-h-[46px] rounded-full border border-[var(--neutral-300)] bg-card px-4 text-end text-sm text-[var(--neutral-950)] focus:border-[var(--brand-600)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-200)]"
                  />
                  {errors.email && (
                    <span className="text-xs font-bold text-[var(--danger-700)]">{errors.email}</span>
                  )}
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="telecom-phone" className="text-sm font-bold text-[var(--neutral-950)]">
                    {m.registration.phoneLabel}{' '}
                    <span className="text-xs font-normal text-muted-foreground">{m.registration.phoneHint}</span>
                  </label>
                  <input
                    id="telecom-phone"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    dir="ltr"
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    placeholder={m.registration.phonePlaceholder}
                    aria-invalid={Boolean(errors.phone)}
                    className="min-h-[46px] rounded-full border border-[var(--neutral-300)] bg-card px-4 text-end text-sm text-[var(--neutral-950)] focus:border-[var(--brand-600)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-200)]"
                  />
                  {errors.phone && (
                    <span className="text-xs font-bold text-[var(--danger-700)]">{errors.phone}</span>
                  )}
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="telecom-child-name" className="text-sm font-bold text-[var(--neutral-950)]">
                    {m.registration.childNameLabel}{' '}
                    <span className="text-xs font-normal text-muted-foreground">
                      {m.registration.childNameHint}
                    </span>
                  </label>
                  <input
                    id="telecom-child-name"
                    type="text"
                    value={childName}
                    onChange={(event) => setChildName(event.target.value)}
                    placeholder={m.registration.childNamePlaceholder}
                    aria-invalid={Boolean(errors.childName)}
                    className="min-h-[46px] rounded-full border border-[var(--neutral-300)] bg-card px-4 text-sm text-[var(--neutral-950)] focus:border-[var(--brand-600)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-200)]"
                  />
                  {errors.childName && (
                    <span className="text-xs font-bold text-[var(--danger-700)]">{errors.childName}</span>
                  )}
                </div>
              </div>

              <fieldset className="flex flex-col gap-1.5">
                <legend className="text-sm font-bold text-[var(--neutral-950)]">
                  {m.registration.childAgeLabel}
                </legend>
                <div className="grid grid-cols-7 gap-1 pt-0.5 sm:flex sm:flex-wrap sm:items-center sm:gap-2">
                  {m.registration.ages.map((age) => {
                    const selected = childAge === age;
                    return (
                      <button
                        key={age}
                        type="button"
                        onClick={() => setChildAge(age)}
                        aria-pressed={selected}
                        className={
                          selected
                            ? 'inline-flex aspect-square w-full items-center justify-center rounded-full bg-[var(--brand-700)] text-sm font-extrabold text-white transition-colors sm:size-11 sm:w-auto'
                            : 'inline-flex aspect-square w-full items-center justify-center rounded-full border border-[var(--neutral-300)] bg-card text-sm font-bold text-[var(--neutral-950)] transition-colors hover:border-[var(--brand-500)] hover:bg-[var(--brand-50)] sm:size-11 sm:w-auto'
                        }
                      >
                        {age}
                      </button>
                    );
                  })}
                </div>
                {errors.childAge && (
                  <span className="text-xs font-bold text-[var(--danger-700)]">{errors.childAge}</span>
                )}
              </fieldset>

              <div className="flex flex-col gap-1">
                <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium text-[var(--neutral-950)]">
                  <input
                    type="checkbox"
                    checked={consent}
                    onChange={(event) => setConsent(event.target.checked)}
                    className="size-5 rounded border-[var(--neutral-400)] accent-[var(--brand-700)]"
                  />
                  <span>{m.registration.consentLabel}</span>
                </label>
                {errors.consent && (
                  <span className="text-xs font-bold text-[var(--danger-700)]">{errors.consent}</span>
                )}
              </div>

              <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center">
                <button
                  type="submit"
                  disabled={submitting}
                  className="telecom-btn-yellow min-h-[48px] w-full px-8 text-sm disabled:opacity-60 sm:w-auto"
                >
                  {submitting ? m.registration.submitting : m.registration.submit}
                </button>
                <p className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                  <ShieldCheck aria-hidden="true" className="size-4 shrink-0 text-[var(--brand-600)]" />
                  {m.registration.privacyNote}
                </p>
              </div>
            </form>
          )}
        </div>

        <aside className="flex flex-col justify-between gap-6 bg-[var(--telecom-reg-side-bg)] p-6 md:p-8">
          <div className="flex flex-col gap-5">
            <div className="rounded-2xl border border-[var(--brand-200)] bg-card p-5 text-center shadow-xs">
              <p className="text-xs font-bold text-[var(--brand-700)]">{m.registration.priceHeading}</p>
              <h3 className="mt-1 text-base font-extrabold text-[var(--neutral-950)]">{course.title}</h3>
              <div className="mt-3">
                <Price
                  money={course.price}
                  lang="ar"
                  className="text-3xl font-extrabold text-[var(--brand-800)]"
                />
              </div>
              <div className="mt-2">
                <ApproximatePriceNote lang="ar" />
              </div>
              <div className="mt-3">
                <TabbyPricePromo price={course.price} />
              </div>
            </div>

            <div className="flex flex-col gap-2 rounded-2xl bg-card/90 p-4 text-xs">
              {m.enrollment.rows.map((row) => {
                const Icon = ENROLLMENT_ICONS[row.id];
                return (
                  <div
                    key={row.id}
                    className="flex items-center justify-between gap-3 border-b border-[var(--neutral-100)] pb-2 last:border-b-0 last:pb-0"
                  >
                    <span className="inline-flex items-center gap-2 font-bold text-[var(--neutral-950)]">
                      <Icon aria-hidden="true" className="size-4 shrink-0 text-[var(--brand-600)]" />
                      {row.label}
                    </span>
                    <span className="text-end font-medium text-[var(--neutral-700)]">{row.value}</span>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-col gap-2.5">
              <h4 className="text-sm font-extrabold text-[var(--neutral-950)]">
                {m.registration.featuresTitle}
              </h4>
              <ul className="flex flex-col gap-2">
                {m.registration.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2 text-xs font-medium text-[var(--neutral-800)]">
                    <span className="mt-0.5 inline-flex size-4 shrink-0 items-center justify-center rounded-full bg-[var(--brand-700)] text-white">
                      <Check aria-hidden="true" className="size-3 stroke-[3]" />
                    </span>
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <AcceptedPayments className="justify-center" />
        </aside>
      </div>
    </section>
  );
}
