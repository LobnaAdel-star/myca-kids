'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import * as React from 'react';
import { useForm } from 'react-hook-form';
import { errorId, Field } from '@/components/auth/Field';
import { forgotPasswordSchema, type ForgotPasswordValues } from '@/components/auth/schemas';
import { Alert, Button, Input, Spinner } from '@/components/ui';
import { clientHttp } from '@/lib/api/http';
import { isApiError, requestPasswordReset } from '@/lib/api';
import { kidsMessages } from '@/lib/kids/messages';
import { kidsPath } from '@/lib/kids/routing';

const m = kidsMessages.auth;

export function KidsForgotPasswordForm() {
  const [sent, setSent] = React.useState(false);
  const [submitError, setSubmitError] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
    mode: 'onTouched',
    defaultValues: { email: '' },
  });

  async function onSubmit(values: ForgotPasswordValues) {
    setSubmitError(null);
    try {
      await requestPasswordReset(clientHttp, values.email, 'kids');
      setSent(true);
    } catch (err) {
      setSubmitError(isApiError(err) ? err.userMessage : m.forgotFailed);
    }
  }

  if (sent) {
    return (
      <div className="flex flex-col gap-5">
        <Alert variant="success">{m.forgotSent}</Alert>
        <Link href={kidsPath('/login')} className="text-center font-semibold text-[var(--text-brand)] underline underline-offset-4">
          {m.backToLogin}
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5">
      {submitError && <Alert variant="danger">{submitError}</Alert>}

      <Field id="forgot-email" label={m.emailLabel} error={errors.email?.message} required>
        <Input
          id="forgot-email"
          type="email"
          autoComplete="email"
          aria-invalid={errors.email ? true : undefined}
          aria-describedby={errors.email ? errorId('forgot-email') : undefined}
          {...register('email')}
        />
      </Field>

      <Button type="submit" size="lg" block disabled={isSubmitting} aria-busy={isSubmitting}>
        {isSubmitting && <Spinner size="sm" />}
        {m.forgotSubmit}
      </Button>

      <p className="text-center text-sm text-[var(--text-secondary)]">
        <Link href={kidsPath('/login')} className="font-semibold text-[var(--text-brand)] underline underline-offset-4">
          {m.backToLogin}
        </Link>
      </p>
    </form>
  );
}
