'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import * as React from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Alert, Button, Checkbox, Input, Label, Spinner } from '@/components/ui';
import { clientHttp } from '@/lib/api/http';
import { ACCOUNT_INACTIVE, isApiError, signIn } from '@/lib/api';
import { useInvalidateMe } from '@/lib/session';
import { errorId, Field, hintId } from './Field';
import { PasswordInput } from './PasswordInput';
import { ADMIN_PATH, landsOnAdmin, rememberReturnUrl, withReturnUrl } from './returnUrl';
import { loginSchema, type LoginValues } from './schemas';

export function LoginForm({ returnUrl, initialIdentifier = '' }: { returnUrl: string; initialIdentifier?: string }) {
  const router = useRouter();
  const invalidateMe = useInvalidateMe();
  const [submitError, setSubmitError] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    mode: 'onTouched',
    defaultValues: { identifier: initialIdentifier, password: '', rememberMe: true },
  });

  async function onSubmit(values: LoginValues) {
    setSubmitError(null);
    try {
      const session = await signIn(clientHttp, {
        login: values.identifier,
        password: values.password,
        rememberMe: values.rememberMe,
      });
      await invalidateMe();

      if (landsOnAdmin(session, returnUrl)) {
        window.location.assign(ADMIN_PATH);
        return;
      }

      router.push(returnUrl);
      router.refresh();
    } catch (err) {
      if (isApiError(err) && err.code === ACCOUNT_INACTIVE) {
        const email = unverifiedEmail(err.data?.email, values.identifier);
        if (email) rememberReturnUrl(email, returnUrl);
        router.push(withReturnUrl(email ? `/verify-email?email=${encodeURIComponent(email)}` : '/verify-email', returnUrl));
        return;
      }
      setSubmitError(
        isApiError(err) ? err.userMessage : 'تعذّر تسجيل الدخول الآن. يرجى إعادة المحاولة.',
      );
    }
  }

  return (
    <div>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5">
        {submitError && (
          <Alert variant="danger" title="فشل تسجيل الدخول">
            {submitError}
          </Alert>
        )}

        <Field
          id="login-identifier"
          label="البريد الإلكتروني أو اسم المستخدم"
          error={errors.identifier?.message}
          hint="يمكنك دائماً الدخول ببريدك الإلكتروني"
        >
          <Input
            id="login-identifier"
            type="text"
            inputMode="text"
            autoComplete="username"
            aria-invalid={errors.identifier ? true : undefined}
            aria-describedby={
              errors.identifier ? errorId('login-identifier') : hintId('login-identifier')
            }
            disabled={isSubmitting}
            {...register('identifier')}
          />
        </Field>

        <Field
          id="login-password"
          label="كلمة المرور"
          error={errors.password?.message}
        >
          <PasswordInput
            id="login-password"
            autoComplete="current-password"
            aria-invalid={errors.password ? true : undefined}
            aria-describedby={errors.password ? errorId('login-password') : undefined}
            disabled={isSubmitting}
            {...register('password')}
          />
        </Field>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Controller
              control={control}
              name="rememberMe"
              render={({ field }) => (
                <Checkbox
                  id="login-remember"
                  checked={field.value}
                  onCheckedChange={(v) => field.onChange(v === true)}
                  onBlur={field.onBlur}
                  disabled={isSubmitting}
                />
              )}
            />
            <Label htmlFor="login-remember" className="cursor-pointer font-normal">
              تذكّرني
            </Label>
          </div>
          <Link
            href="/forgot-password"
            className="text-sm text-primary underline underline-offset-4"
          >
            نسيت كلمة المرور؟
          </Link>
        </div>

        <Button type="submit" size="lg" block disabled={isSubmitting} className="mt-3 font-semibold">
          {isSubmitting ? (
            <>
              <Spinner size="sm" className="text-current" /> جارٍ تسجيل الدخول…
            </>
          ) : (
            'تسجيل الدخول'
          )}
        </Button>
      </form>
    </div>
  );
}

function unverifiedEmail(relayedEmail: unknown, identifier: string): string | null {
  if (typeof relayedEmail === 'string' && relayedEmail) return relayedEmail;
  return identifier.includes('@') ? identifier : null;
}
