'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import * as React from 'react';
import { useForm } from 'react-hook-form';
import { errorId, Field } from '@/components/auth/Field';
import { recallReturnUrl, withReturnUrl } from '@/components/auth/returnUrl';
import { verifyEmailSchema, type VerifyEmailValues } from '@/components/auth/schemas';
import { Alert, Button, Input, Spinner } from '@/components/ui';
import { clientHttp } from '@/lib/api/http';
import { isApiError, resendVerification, verifyEmail } from '@/lib/api';
import { kidsMessages } from '@/lib/kids/messages';
import { kidsPath } from '@/lib/kids/routing';

const m = kidsMessages.auth;

export function KidsVerifyEmailForm({
  initialEmail,
  initialCode,
  returnUrl,
}: {
  initialEmail: string;
  initialCode: string;
  returnUrl: string;
}) {
  const router = useRouter();
  const [notice, setNotice] = React.useState<{ tone: 'success' | 'danger'; text: string } | null>(null);

  const {
    register,
    handleSubmit,
    getValues,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<VerifyEmailValues>({
    resolver: zodResolver(verifyEmailSchema),
    mode: 'onTouched',
    defaultValues: { email: initialEmail, code: initialCode },
  });

  async function onSubmit(values: VerifyEmailValues) {
    setNotice(null);
    try {
      await verifyEmail(clientHttp, values.email, values.code);
      const remembered = recallReturnUrl(values.email);
      setNotice({ tone: 'success', text: m.verifyDone });
      router.push(withReturnUrl(kidsPath('/login'), remembered || returnUrl));
      router.refresh();
    } catch (err) {
      if (isApiError(err)) {
        const emailError = err.fieldError('email');
        const codeError = err.fieldError('code');
        if (emailError) setError('email', { type: 'server', message: emailError });
        if (codeError) setError('code', { type: 'server', message: codeError });
        if (!emailError && !codeError) setNotice({ tone: 'danger', text: err.userMessage });
        return;
      }
      setNotice({ tone: 'danger', text: m.verifyFailed });
    }
  }

  async function resend() {
    setNotice(null);
    try {
      await resendVerification(clientHttp, getValues('email').trim(), 'kids');
      setNotice({ tone: 'success', text: m.resendDone });
    } catch (err) {
      setNotice({ tone: 'danger', text: isApiError(err) ? err.userMessage : m.verifyFailed });
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5">
      {notice && (
        <Alert variant={notice.tone === 'success' ? 'success' : 'danger'}>{notice.text}</Alert>
      )}

      <Field id="verify-email" label={m.emailLabel} error={errors.email?.message} required>
        <Input
          id="verify-email"
          type="email"
          autoComplete="email"
          aria-invalid={errors.email ? true : undefined}
          aria-describedby={errors.email ? errorId('verify-email') : undefined}
          {...register('email')}
        />
      </Field>

      <Field id="verify-code" label={m.codeLabel} error={errors.code?.message} required>
        <Input
          id="verify-code"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          aria-invalid={errors.code ? true : undefined}
          aria-describedby={errors.code ? errorId('verify-code') : undefined}
          {...register('code')}
        />
      </Field>

      <Button type="submit" size="lg" block disabled={isSubmitting} aria-busy={isSubmitting}>
        {isSubmitting && <Spinner size="sm" />}
        {m.verifySubmit}
      </Button>

      <Button type="button" variant="outline" block onClick={() => void resend()}>
        {m.resend}
      </Button>

      <p className="text-center text-sm text-[var(--text-secondary)]">
        <Link href={kidsPath('/login')} className="font-semibold text-[var(--text-brand)] underline underline-offset-4">
          {m.backToLogin}
        </Link>
      </p>
    </form>
  );
}
