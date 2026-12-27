'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import * as React from 'react';
import { Controller, useForm } from 'react-hook-form';
import { errorId, Field } from '@/components/auth/Field';
import { PasswordInput } from '@/components/auth/PasswordInput';
import { rememberReturnUrl, withReturnUrl } from '@/components/auth/returnUrl';
import { registerSchema, type RegisterValues } from '@/components/auth/schemas';
import { Alert, Button, Checkbox, Input, Spinner } from '@/components/ui';
import { clientHttp } from '@/lib/api/http';
import { isApiError, signUp } from '@/lib/api';
import { kidsMessages } from '@/lib/kids/messages';
import { kidsPath } from '@/lib/kids/routing';

const m = kidsMessages.auth;

export function KidsRegisterForm({ returnUrl }: { returnUrl: string }) {
  const router = useRouter();
  const [submitError, setSubmitError] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    mode: 'onTouched',
    defaultValues: { username: '', email: '', phone: '', password: '', acceptTerms: false },
  });

  async function onSubmit(values: RegisterValues) {
    setSubmitError(null);
    try {
      const result = await signUp(clientHttp, {
        username: values.username,
        email: values.email,
        phone: values.phone,
        password: values.password,
        context: 'kids',
      });

      if (result.verificationRequired) {
        const email = result.email ?? values.email;
        rememberReturnUrl(email, returnUrl);
        router.push(withReturnUrl(`${kidsPath('/verify-email')}?email=${encodeURIComponent(email)}`, returnUrl));
        router.refresh();
        return;
      }

      if (!result.signedIn) {
        router.push(withReturnUrl(kidsPath('/login'), returnUrl));
        router.refresh();
        return;
      }

      router.push(returnUrl);
      router.refresh();
    } catch (err) {
      if (isApiError(err)) {
        const field = err.fieldError('email') ?? err.fieldError('username') ?? err.fieldError('phone');
        if (field) {
          setError(err.fieldError('email') ? 'email' : err.fieldError('username') ? 'username' : 'phone', { type: 'server', message: field });
          return;
        }
        setSubmitError(err.userMessage);
        return;
      }
      setSubmitError(m.registerFailed);
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5">
      {submitError && (
        <Alert variant="danger" title={m.registerFailed}>
          {submitError}
        </Alert>
      )}

      <Field id="register-username" label={m.usernameLabel} error={errors.username?.message} required>
        <Input
          id="register-username"
          autoComplete="username"
          aria-invalid={errors.username ? true : undefined}
          aria-describedby={errors.username ? errorId('register-username') : undefined}
          {...register('username')}
        />
      </Field>

      <Field id="register-email" label={m.emailLabel} error={errors.email?.message} required>
        <Input
          id="register-email"
          type="email"
          autoComplete="email"
          aria-invalid={errors.email ? true : undefined}
          aria-describedby={errors.email ? errorId('register-email') : undefined}
          {...register('email')}
        />
      </Field>

      <Field id="register-phone" label={m.phoneLabel} error={errors.phone?.message} required>
        <Input
          id="register-phone"
          type="tel"
          autoComplete="tel"
          aria-invalid={errors.phone ? true : undefined}
          aria-describedby={errors.phone ? errorId('register-phone') : undefined}
          {...register('phone')}
        />
      </Field>

      <Field id="register-password" label={m.newPasswordLabel} error={errors.password?.message} required>
        <PasswordInput
          id="register-password"
          autoComplete="new-password"
          aria-invalid={errors.password ? true : undefined}
          aria-describedby={errors.password ? errorId('register-password') : undefined}
          {...register('password')}
        />
      </Field>

      <Controller
        control={control}
        name="acceptTerms"
        render={({ field }) => (
          <label className="flex items-start gap-2 text-sm">
            <Checkbox checked={field.value} onCheckedChange={(v) => field.onChange(v === true)} />
            <span>
              {m.acceptTerms}
              {errors.acceptTerms && <span className="block text-[var(--text-error)]">{errors.acceptTerms.message}</span>}
            </span>
          </label>
        )}
      />

      <Button type="submit" size="lg" block disabled={isSubmitting} aria-busy={isSubmitting}>
        {isSubmitting && <Spinner size="sm" />}
        {m.registerSubmit}
      </Button>

      <p className="text-center text-sm text-[var(--text-secondary)]">
        {m.hasAccount}{' '}
        <Link href={withReturnUrl(kidsPath('/login'), returnUrl)} className="font-semibold text-[var(--text-brand)] underline underline-offset-4">
          {m.loginSubmit}
        </Link>
      </p>
    </form>
  );
}
