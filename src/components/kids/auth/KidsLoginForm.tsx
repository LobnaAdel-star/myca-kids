'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import * as React from 'react';
import { Controller, useForm } from 'react-hook-form';
import { errorId, Field } from '@/components/auth/Field';
import { PasswordInput } from '@/components/auth/PasswordInput';
import { loginSchema, type LoginValues } from '@/components/auth/schemas';
import { rememberReturnUrl, withReturnUrl } from '@/components/auth/returnUrl';
import { Alert, Button, Checkbox, Input, Spinner } from '@/components/ui';
import { clientHttp } from '@/lib/api/http';
import { ACCOUNT_INACTIVE, isApiError, signIn } from '@/lib/api';
import { kidsMessages } from '@/lib/kids/messages';
import { kidsPath } from '@/lib/kids/routing';
import { useInvalidateMe } from '@/lib/session';

const m = kidsMessages.auth;

export function KidsLoginForm({ returnUrl }: { returnUrl: string }) {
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
    defaultValues: { identifier: '', password: '', rememberMe: true },
  });

  async function onSubmit(values: LoginValues) {
    setSubmitError(null);
    try {
      await signIn(clientHttp, {
        login: values.identifier,
        password: values.password,
        rememberMe: values.rememberMe,
      });
      await invalidateMe();
      router.push(returnUrl);
      router.refresh();
    } catch (err) {
      if (isApiError(err) && err.code === ACCOUNT_INACTIVE) {
        const data = err.data as { email?: unknown } | undefined;
        const email = typeof data?.email === 'string' ? data.email : values.identifier.includes('@') ? values.identifier.trim() : '';
        if (email) rememberReturnUrl(email, returnUrl);
        const target = email ? `${kidsPath('/verify-email')}?email=${encodeURIComponent(email)}` : kidsPath('/verify-email');
        router.push(withReturnUrl(target, returnUrl));
        return;
      }
      setSubmitError(isApiError(err) ? err.userMessage : m.loginFailed);
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5">
      {submitError && (
        <Alert variant="danger" title={m.loginFailedTitle}>
          {submitError}
        </Alert>
      )}

      <Field id="login-identifier" label={m.identifierLabel} error={errors.identifier?.message} required>
        <Input
          id="login-identifier"
          autoComplete="username"
          aria-invalid={errors.identifier ? true : undefined}
          aria-describedby={errors.identifier ? errorId('login-identifier') : undefined}
          {...register('identifier')}
        />
      </Field>

      <Field id="login-password" label={m.passwordLabel} error={errors.password?.message} required>
        <PasswordInput
          id="login-password"
          autoComplete="current-password"
          aria-invalid={errors.password ? true : undefined}
          aria-describedby={errors.password ? errorId('login-password') : undefined}
          {...register('password')}
        />
      </Field>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Controller
          control={control}
          name="rememberMe"
          render={({ field }) => (
            <label className="flex items-center gap-2 text-sm">
              <Checkbox checked={field.value} onCheckedChange={(v) => field.onChange(v === true)} />
              {m.rememberMe}
            </label>
          )}
        />
        <Link href={kidsPath('/forgot-password')} className="text-sm font-semibold text-[var(--text-brand)] underline underline-offset-4">
          {m.forgotLink}
        </Link>
      </div>

      <Button type="submit" size="lg" block disabled={isSubmitting} aria-busy={isSubmitting}>
        {isSubmitting && <Spinner size="sm" />}
        {m.loginSubmit}
      </Button>

      <p className="text-center text-sm text-[var(--text-secondary)]">
        {m.noAccount}{' '}
        <Link href={withReturnUrl(kidsPath('/register'), returnUrl)} className="font-semibold text-[var(--text-brand)] underline underline-offset-4">
          {m.createAccount}
        </Link>
      </p>
    </form>
  );
}
