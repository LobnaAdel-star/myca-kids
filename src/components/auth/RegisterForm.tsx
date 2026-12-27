'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import * as React from 'react';
import { Controller, useForm, useWatch, type Path } from 'react-hook-form';
import { Alert, Button, Checkbox, Input, Label, Spinner } from '@/components/ui';
import { trackSignUp } from '@/lib/analytics';
import { clientHttp } from '@/lib/api/http';
import { isApiError, signUp, type ApiError } from '@/lib/api';
import { clearSignupPrefill, readSignupPrefill, sessionStore } from '@/lib/landing/signupPrefill';
import { useInvalidateMe } from '@/lib/session';
import { errorId, Field, hintId } from './Field';
import { LOGIN_NOTICE_PARAM } from './notice';
import { PasswordInput } from './PasswordInput';
import { rememberReturnUrl, withReturnUrl } from './returnUrl';
import { registerSchema, type RegisterValues } from './schemas';
import { availabilityVerdict, USERNAME_CHECK_PATH, type UsernameAvailability } from './usernameRules';

const REGISTRATION_DISABLED_CODES = new Set(['registration_disabled', 'users_can_not_register']);
const REGISTRATION_DISABLED_MESSAGE =
  'التسجيل الذاتي متوقف على المنصة حالياً، فلا يمكن إنشاء حساب جديد من هنا. تواصل مع فريق الدعم لفتح حساب لك.';

const REGISTRATION_FAILED_MESSAGE = 'تعذّر إنشاء الحساب. تحقّق من البيانات وحاول مرة أخرى.';

const SERVER_FIELDS = ['username', 'email', 'phone', 'password'] as const satisfies readonly Path<RegisterValues>[];

const SERVER_FIELD_COPY: Partial<Record<(typeof SERVER_FIELDS)[number], string>> = {
  username: 'اسم المستخدم مستخدم بالفعل أو غير صالح',
  email: 'البريد الإلكتروني غير صالح أو مستخدم بالفعل',
};

const VERDICT_COPY = {
  taken: 'اسم المستخدم مستخدم بالفعل',
  unavailable: 'اسم المستخدم غير متاح',
} as const;

const USERNAME_HINT = 'من 3 إلى 30 حرفاً، أحرف إنجليزية صغيرة وأرقام و . _ - فقط';
const USERNAME_DEBOUNCE_MS = 400;

function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = React.useState(value);
  React.useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delayMs);
    return () => window.clearTimeout(timer);
  }, [value, delayMs]);
  return debounced;
}

function useUsernameVerdict(typed: string) {
  const normalized = typed.trim().toLowerCase();
  const debounced = useDebouncedValue(normalized, USERNAME_DEBOUNCE_MS);
  const wellFormed = registerSchema.shape.username.safeParse(debounced).success;

  const availability = useQuery({
    queryKey: ['auth', 'username-available', debounced],
    queryFn: async () => {
      const body = await clientHttp<{ data?: UsernameAvailability }>('GET', USERNAME_CHECK_PATH, {
        query: { username: debounced },
      });
      return body.data ?? null;
    },
    enabled: wellFormed,
    retry: false,
    staleTime: 30_000,
  });

  if (!wellFormed || debounced !== normalized) return null;
  return availabilityVerdict(availability.data ?? undefined, availability.isError);
}

export interface RegisterFormProps {
  returnUrl: string;
  initialValues?: { email: string; phone: string };
  profile?: { firstName: string; lastName: string };
}

export function RegisterForm({ returnUrl, initialValues, profile }: RegisterFormProps) {
  const router = useRouter();
  const invalidateMe = useInvalidateMe();
  const [submitError, setSubmitError] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    control,
    setError,
    setValue,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    mode: 'onTouched',
    defaultValues: {
      username: '',
      email: initialValues?.email ?? '',
      phone: initialValues?.phone ?? '',
      password: '',
      acceptTerms: false,
    },
  });

  React.useEffect(() => {
    if (initialValues || profile) return;
    const prefill = readSignupPrefill(sessionStore());
    if (!prefill) return;
    if (!getValues('email')) setValue('email', prefill.email);
    if (!getValues('phone')) setValue('phone', prefill.phone);
  }, [initialValues, profile, getValues, setValue]);

  const typedUsername = useWatch({ control, name: 'username' });
  const verdict = useUsernameVerdict(typedUsername);
  const lowercasedUsername = typedUsername.trim().toLowerCase();
  const showsPreview = typedUsername !== typedUsername.toLowerCase();
  const verdictText = !errors.username && verdict && verdict !== 'available' ? VERDICT_COPY[verdict] : null;

  function applyServerFieldErrors(err: ApiError): boolean {
    let bound = false;
    for (const field of SERVER_FIELDS) {
      const message = err.fieldError(field);
      if (!message) continue;
      setError(field, { type: 'server', message: SERVER_FIELD_COPY[field] ?? message });
      bound = true;
    }
    return bound;
  }

  async function onSubmit(values: RegisterValues) {
    setSubmitError(null);
    const names = profile ?? readSignupPrefill(sessionStore());
    try {
      const result: {
        user?: unknown;
        signedIn?: boolean;
        verificationRequired?: boolean;
        email?: string;
      } = await signUp(clientHttp, {
        username: values.username,
        email: values.email,
        phone: values.phone,
        password: values.password,
        firstName: names?.firstName,
        lastName: names?.lastName,
      });

      trackSignUp('email');
      clearSignupPrefill(sessionStore());

      if (result.verificationRequired) {
        const email = result.email || values.email;
        rememberReturnUrl(email, returnUrl);
        router.push(withReturnUrl(`/verify-email?email=${encodeURIComponent(email)}`, returnUrl));
        router.refresh();
        return;
      }

      if (result.signedIn === false) {
        router.push(withReturnUrl(`/login?${LOGIN_NOTICE_PARAM}=registered`, returnUrl));
        router.refresh();
        return;
      }

      await invalidateMe();
      router.push(returnUrl);
      router.refresh();
    } catch (err) {
      if (!isApiError(err)) {
        setSubmitError('تعذّر إنشاء حسابك الآن. يرجى إعادة المحاولة.');
        return;
      }
      if (REGISTRATION_DISABLED_CODES.has(err.code)) {
        setSubmitError(REGISTRATION_DISABLED_MESSAGE);
        return;
      }
      if (err.status === 422) {
        if (!applyServerFieldErrors(err)) setSubmitError(REGISTRATION_FAILED_MESSAGE);
        return;
      }
      setSubmitError(err.userMessage);
    }
  }

  const usernameDescribedBy = errors.username
    ? errorId('register-username')
    : [hintId('register-username'), showsPreview ? 'register-username-preview' : null, 'register-username-availability']
        .filter(Boolean)
        .join(' ');

  return (
    <div>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5">
        {submitError && (
          <Alert variant="danger" title="فشل إنشاء الحساب">
            {submitError}
          </Alert>
        )}

        <Field
          id="register-username"
          label="اسم المستخدم"
          error={errors.username?.message}
          hint={USERNAME_HINT}
        >
          <Input
            id="register-username"
            dir="ltr"
            className="text-start"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            aria-invalid={errors.username ? true : undefined}
            aria-describedby={usernameDescribedBy}
            disabled={isSubmitting}
            {...register('username')}
          />
          {showsPreview && (
            <p id="register-username-preview" className="text-xs text-muted-foreground">
              سيُحفظ باسم: <bdi dir="ltr">{lowercasedUsername}</bdi>
            </p>
          )}
          <p
            id="register-username-availability"
            aria-live="polite"
            className="text-xs font-medium text-danger empty:sr-only"
          >
            {verdictText}
          </p>
        </Field>

        <Field
          id="register-email"
          label="البريد الإلكتروني"
          error={errors.email?.message}
        >
          <Input
            id="register-email"
            type="email"
            autoComplete="email"
            aria-invalid={errors.email ? true : undefined}
            aria-describedby={errors.email ? errorId('register-email') : undefined}
            disabled={isSubmitting}
            {...register('email')}
          />
        </Field>

        <Field
          id="register-phone"
          label="رقم الهاتف"
          error={errors.phone?.message}
          hint="اكتب رمز الدولة بعد +، مثل ‎+966‎ أو ‎+20‎. سيُستخدم لإتمام عمليات الدفع والتواصل بشأن طلبك."
        >
          <Input
            id="register-phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            dir="ltr"
            className="text-start"
            aria-invalid={errors.phone ? true : undefined}
            aria-describedby={
              errors.phone ? errorId('register-phone') : hintId('register-phone')
            }
            disabled={isSubmitting}
            {...register('phone')}
          />
        </Field>

        <Field
          id="register-password"
          label="كلمة المرور"
          error={errors.password?.message}
          hint="8 أحرف على الأقل."
        >
          <PasswordInput
            id="register-password"
            autoComplete="new-password"
            aria-invalid={errors.password ? true : undefined}
            aria-describedby={
              errors.password ? errorId('register-password') : hintId('register-password')
            }
            disabled={isSubmitting}
            {...register('password')}
          />
        </Field>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-start gap-2">
            <Controller
              control={control}
              name="acceptTerms"
              render={({ field }) => (
                <Checkbox
                  id="register-terms"
                  className="mt-0.5"
                  checked={field.value}
                  onCheckedChange={(v) => field.onChange(v === true)}
                  onBlur={field.onBlur}
                  aria-invalid={errors.acceptTerms ? true : undefined}
                  aria-describedby={
                    errors.acceptTerms ? errorId('register-terms') : undefined
                  }
                  disabled={isSubmitting}
                />
              )}
            />
            <Label htmlFor="register-terms" className="cursor-pointer font-normal leading-snug">
              أوافق على{' '}
              <Link
                href="/terms"
                className="font-semibold text-primary underline underline-offset-4"
              >
                شروط الخدمة
              </Link>{' '}
              و{' '}
              <Link
                href="/privacy"
                className="font-semibold text-primary underline underline-offset-4"
              >
                سياسة الخصوصية
              </Link>
              .
            </Label>
          </div>
          {errors.acceptTerms && (
            <p
              id={errorId('register-terms')}
              role="alert"
              className="text-xs font-medium text-danger"
            >
              {errors.acceptTerms.message}
            </p>
          )}
        </div>

        <Button type="submit" size="lg" block disabled={isSubmitting} className="mt-3 font-semibold">
          {isSubmitting ? (
            <>
              <Spinner size="sm" className="text-current" /> جارٍ إنشاء الحساب…
            </>
          ) : (
            'إنشاء حساب'
          )}
        </Button>
      </form>
    </div>
  );
}
