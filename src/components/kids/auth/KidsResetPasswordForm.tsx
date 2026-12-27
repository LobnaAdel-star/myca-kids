'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import * as React from 'react';
import { useForm } from 'react-hook-form';
import { errorId, Field } from '@/components/auth/Field';
import { PasswordInput } from '@/components/auth/PasswordInput';
import { RESET_TOKEN_PATTERN, resetPasswordSchema, type ResetPasswordValues } from '@/components/auth/schemas';
import { Alert, Button, Spinner } from '@/components/ui';
import { clientHttp } from '@/lib/api/http';
import { isApiError, resetPassword } from '@/lib/api';
import { kidsMessages } from '@/lib/kids/messages';
import { kidsPath } from '@/lib/kids/routing';

const m = kidsMessages.auth;

export function KidsResetPasswordForm({ token, email }: { token: string; email: string }) {
  const linkLooksValid = RESET_TOKEN_PATTERN.test(token) && email.length > 0;
  const [done, setDone] = React.useState(false);
  const [submitError, setSubmitError] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    mode: 'onTouched',
    defaultValues: { password: '', confirmPassword: '' },
  });

  if (!linkLooksValid) {
    return (
      <div className="flex flex-col gap-5">
        <Alert variant="danger">{m.resetInvalid}</Alert>
        <Link href={kidsPath('/forgot-password')} className="text-center font-semibold text-[var(--text-brand)] underline underline-offset-4">
          {m.forgotLink}
        </Link>
      </div>
    );
  }

  async function onSubmit(values: ResetPasswordValues) {
    setSubmitError(null);
    try {
      await resetPassword(clientHttp, values.password, token, email);
      setDone(true);
    } catch (err) {
      setSubmitError(isApiError(err) ? err.userMessage : m.resetFailed);
    }
  }

  if (done) {
    return (
      <div className="flex flex-col gap-5">
        <Alert variant="success">{m.resetDone}</Alert>
        <Link href={kidsPath('/login')} className="text-center font-semibold text-[var(--text-brand)] underline underline-offset-4">
          {m.backToLogin}
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5">
      {submitError && <Alert variant="danger">{submitError}</Alert>}

      <Field id="reset-password" label={m.newPasswordLabel} error={errors.password?.message} required>
        <PasswordInput
          id="reset-password"
          autoComplete="new-password"
          aria-invalid={errors.password ? true : undefined}
          aria-describedby={errors.password ? errorId('reset-password') : undefined}
          {...register('password')}
        />
      </Field>

      <Field id="reset-confirm" label={m.confirmPasswordLabel} error={errors.confirmPassword?.message} required>
        <PasswordInput
          id="reset-confirm"
          autoComplete="new-password"
          aria-invalid={errors.confirmPassword ? true : undefined}
          aria-describedby={errors.confirmPassword ? errorId('reset-confirm') : undefined}
          {...register('confirmPassword')}
        />
      </Field>

      <Button type="submit" size="lg" block disabled={isSubmitting} aria-busy={isSubmitting}>
        {isSubmitting && <Spinner size="sm" />}
        {m.resetSubmit}
      </Button>
    </form>
  );
}
