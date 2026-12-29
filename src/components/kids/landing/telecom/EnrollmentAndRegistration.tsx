'use client';

import { Calendar, Check, Copy, Laptop, Users } from 'lucide-react';
import { useState } from 'react';
import { telecomLandingMessages as m } from '@/lib/kids/messages/telecom-landing';
import {
  createRegistrationEventId,
  trackLandingRegistrationSuccess,
} from '@/lib/kids/landing-tracking';
import {
  buildRegistrationMessage,
  nextIncompleteStation,
  telecomRegistrationSchema,
  type StationNumber,
} from '@/lib/kids/telecom-landing';
import {
  CalloutRobotIllustration,
  FamilyRobotIllustration,
  HeadingSparkles,
  WavingRobotIllustration,
} from './TelecomIllustrations';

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
  onOpenCourseInfo: () => void;
}

const ENROLLMENT_ICONS = {
  age: Users,
  method: Laptop,
  schedule: Calendar,
} as const;

export function EnrollmentSection({ onOpenCourseInfo }: EnrollmentSectionProps) {
  return (
    <section id="plan" className="kids-frame kids-frame--wide py-12 lg:py-16">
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
            onClick={onOpenCourseInfo}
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

const STEP_COLORS = ['bg-[var(--telecom-s1)]', 'bg-[var(--telecom-s2)]', 'bg-[var(--telecom-s3)]'] as const;

interface FieldErrors {
  parentName?: string;
  phone?: string;
  childName?: string;
  childAge?: string;
  consent?: string;
}

export function RegistrationSection() {
  const [parentName, setParentName] = useState('');
  const [phone, setPhone] = useState('');
  const [childName, setChildName] = useState('');
  const [childAge, setChildAge] = useState<number | null>(null);
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [preparedRequest, setPreparedRequest] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const parsed = telecomRegistrationSchema.safeParse({
      parentName,
      phone,
      childName,
      childAge: childAge ?? 0,
      consent,
    });

    if (!parsed.success) {
      const nextErrors: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof FieldErrors | undefined;
        if (key && !nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setErrors(nextErrors);
      setPreparedRequest(null);
      return;
    }

    setErrors({});
    setPreparedRequest(buildRegistrationMessage(parsed.data));
    setCopied(false);
    trackLandingRegistrationSuccess({
      id: createRegistrationEventId(),
      courseSlug: 'telecom-kids',
      courseName: m.metaTitle,
    });
  };

  const handleCopy = async () => {
    if (!preparedRequest || typeof navigator === 'undefined' || !navigator.clipboard) return;
    await navigator.clipboard.writeText(preparedRequest);
    setCopied(true);
  };

  return (
    <section id="register" className="kids-frame kids-frame--wide pb-14 pt-6 lg:pb-20">
      <div className="mb-8 flex flex-col items-center gap-2 text-center">
        <HeadingSparkles>
          <h2 className="text-[length:var(--font-size-h2)] font-extrabold text-[var(--neutral-950)]">
            {m.registration.title}
          </h2>
        </HeadingSparkles>
        <p className="text-sm text-muted-foreground md:text-base">{m.registration.subtitle}</p>
      </div>

      <div className="telecom-card mx-auto grid max-w-5xl overflow-hidden lg:grid-cols-[1.55fr_1fr]">
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5 p-6 md:p-8">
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
              {errors.parentName && <span className="text-xs font-bold text-[var(--danger-700)]">{errors.parentName}</span>}
            </div>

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
              {errors.phone && <span className="text-xs font-bold text-[var(--danger-700)]">{errors.phone}</span>}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="telecom-child-name" className="text-sm font-bold text-[var(--neutral-950)]">
                {m.registration.childNameLabel}{' '}
                <span className="text-xs font-normal text-muted-foreground">{m.registration.childNameHint}</span>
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
              {errors.childName && <span className="text-xs font-bold text-[var(--danger-700)]">{errors.childName}</span>}
            </div>

            <fieldset className="flex flex-col gap-1.5">
              <legend className="text-sm font-bold text-[var(--neutral-950)]">{m.registration.childAgeLabel}</legend>
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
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
                          ? 'inline-flex size-11 items-center justify-center rounded-full bg-[var(--brand-700)] text-sm font-extrabold text-white transition-colors'
                          : 'inline-flex size-11 items-center justify-center rounded-full border border-[var(--neutral-300)] bg-card text-sm font-bold text-[var(--neutral-950)] transition-colors hover:border-[var(--brand-500)] hover:bg-[var(--brand-50)]'
                      }
                    >
                      {age}
                    </button>
                  );
                })}
              </div>
              {errors.childAge && <span className="text-xs font-bold text-[var(--danger-700)]">{errors.childAge}</span>}
            </fieldset>
          </div>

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
            {errors.consent && <span className="text-xs font-bold text-[var(--danger-700)]">{errors.consent}</span>}
          </div>

          <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center">
            <button type="submit" className="telecom-btn-yellow min-h-[48px] w-full px-8 text-sm sm:w-auto">
              {m.registration.submit}
            </button>
            <p className="text-xs text-muted-foreground">{m.registration.privacyNote}</p>
          </div>

          {preparedRequest && (
            <div role="status" className="flex flex-col gap-3 rounded-2xl bg-[var(--brand-50)] p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-extrabold text-[var(--brand-800)]">{m.registration.preparedTitle}</span>
                <button
                  type="button"
                  onClick={() => void handleCopy()}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-card px-3.5 text-xs font-bold text-[var(--brand-800)] shadow-xs hover:bg-[var(--brand-100)]"
                >
                  {copied ? <Check aria-hidden="true" className="size-3.5" /> : <Copy aria-hidden="true" className="size-3.5" />}
                  {copied ? m.registration.copied : m.registration.copyRequest}
                </button>
              </div>
              <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-[var(--neutral-900)]">
                {preparedRequest}
              </pre>
            </div>
          )}
        </form>

        <div className="flex flex-col justify-between gap-6 bg-[var(--telecom-reg-side-bg)] p-6 md:p-8">
          <div className="flex flex-col gap-4">
            <h3 className="text-lg font-extrabold text-[var(--neutral-950)]">{m.registration.stepsTitle}</h3>
            <ol className="flex flex-col gap-3.5">
              {m.registration.steps.map((step, index) => (
                <li key={step} className="flex items-center gap-3 text-sm font-bold text-[var(--neutral-950)]">
                  <span
                    className={`inline-flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-extrabold text-[var(--neutral-950)] ${STEP_COLORS[index]}`}
                  >
                    {index + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>

          <WavingRobotIllustration />
        </div>
      </div>
    </section>
  );
}
