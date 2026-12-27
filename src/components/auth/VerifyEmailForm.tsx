'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { KeyRound, MailCheck, RotateCcw } from 'lucide-react';
import Link from 'next/link';
import * as React from 'react';
import { useForm } from 'react-hook-form';
import { Alert, Button, Input, Spinner } from '@/components/ui';
import { isApiError, resendVerification, verifyEmail } from '@/lib/api';
import { clientHttp } from '@/lib/api/http';
import { errorId, Field, hintId } from './Field';
import { rateLimitMessage } from './messages';
import { DEFAULT_RETURN_URL, recallReturnUrl, withReturnUrl } from './returnUrl';
import { verifyEmailSchema, type VerifyEmailValues } from './schemas';

export function VerifyEmailForm({
  initialEmail,
  initialCode,
  returnUrl,
}: {
  initialEmail: string;
  initialCode: string;
  returnUrl: string;
}) {
  const [verifiedEmail, setVerifiedEmail] = React.useState<string | null>(null);
  const [loginHref, setLoginHref] = React.useState('/login');
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [resent, setResent] = React.useState(false);
  const [resending, setResending] = React.useState(false);
  const [resendError, setResendError] = React.useState<string | null>(null);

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
    setSubmitError(null);
    setResent(false);
    setResendError(null);
    try {
      await verifyEmail(clientHttp, values.email, values.code);
      const remembered = recallReturnUrl(values.email);
      setLoginHref(withReturnUrl('/login', returnUrl === DEFAULT_RETURN_URL ? remembered : returnUrl));
      setVerifiedEmail(values.email);
    } catch (err) {
      if (!isApiError(err)) {
        setSubmitError('تعذّر تأكيد البريد الآن. حاول مرة أخرى بعد قليل.');
        return;
      }
      if (err.kind === 'rate_limited') {
        setSubmitError(rateLimitMessage(err.retryAfter));
        return;
      }
      const emailError = err.fieldError('email');
      const codeError = err.fieldError('code');
      if (emailError || codeError) {
        if (emailError) setError('email', { type: 'server', message: emailError });
        if (codeError) setError('code', { type: 'server', message: codeError });
        return;
      }
      if (err.status === 422) {
        setSubmitError('الرمز غير صحيح أو انتهت صلاحيته. يمكنك طلب رمز جديد أدناه.');
        return;
      }
      setSubmitError(err.userMessage);
    }
  }

  async function onResend() {
    setResendError(null);
    setResent(false);
    setResending(true);
    try {
      await resendVerification(clientHttp, getValues('email').trim());
      setResent(true);
    } catch (err) {
      setResendError(
        isApiError(err) && err.kind === 'rate_limited'
          ? rateLimitMessage(err.retryAfter)
          : 'تعذّر إرسال رمز جديد. حاول مرة أخرى بعد قليل.',
      );
    } finally {
      setResending(false);
    }
  }

  if (verifiedEmail !== null) {
    return (
      <div className="flex flex-col gap-4">
        <Alert variant="success" title="تم تأكيد بريدك الإلكتروني">
          <p>
            أصبح حساب{' '}
            <span dir="ltr" className="font-medium text-foreground">
              {verifiedEmail}
            </span>{' '}
            نشطاً ويمكنك تسجيل الدخول الآن.
          </p>
        </Alert>

        <Button asChild block>
          <Link href={loginHref}>
            <MailCheck className="size-4" aria-hidden />
            العودة إلى تسجيل الدخول
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5">
        {submitError && (
          <Alert variant="danger" title="تعذّر تأكيد البريد">
            {submitError}
          </Alert>
        )}

        <Field id="verify-email" label="البريد الإلكتروني" error={errors.email?.message}>
          <Input
            id="verify-email"
            type="email"
            autoComplete="email"
            aria-invalid={errors.email ? true : undefined}
            aria-describedby={errors.email ? errorId('verify-email') : undefined}
            disabled={isSubmitting}
            {...register('email')}
          />
        </Field>

        <Field
          id="verify-code"
          label="رمز التحقق"
          error={errors.code?.message}
          hint="رمز من 6 أرقام أرسلناه إلى بريدك الإلكتروني."
        >
          <Input
            id="verify-code"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            dir="ltr"
            className="text-center font-mono tracking-[0.5em]"
            aria-invalid={errors.code ? true : undefined}
            aria-describedby={errors.code ? errorId('verify-code') : hintId('verify-code')}
            disabled={isSubmitting}
            {...register('code')}
          />
        </Field>

        <Button type="submit" size="lg" block disabled={isSubmitting} className="mt-3 font-semibold">
          {isSubmitting ? (
            <>
              <Spinner size="sm" className="text-current" /> جارٍ التأكيد…
            </>
          ) : (
            <>
              <KeyRound className="size-4" aria-hidden />
              تأكيد البريد الإلكتروني
            </>
          )}
        </Button>
      </form>

      <div className="flex flex-col gap-2 border-t border-border pt-4 text-sm text-muted-foreground">
        <p className="text-center">لم يصلك الرمز أو انتهت صلاحيته؟ سنرسل لك رمزاً جديداً.</p>
        {resendError && <p className="text-center text-xs font-medium text-danger">{resendError}</p>}
        {resent && (
          <p className="text-center text-xs font-medium text-success">
            إن كان هذا البريد بحاجة إلى تحقق، فسيصلك رمز جديد خلال دقائق.
          </p>
        )}
        <Button type="button" variant="outline" block disabled={resending} onClick={onResend}>
          {resending ? (
            <Spinner size="sm" className="text-current" />
          ) : (
            <RotateCcw className="size-4" aria-hidden />
          )}
          إعادة إرسال الرمز
        </Button>
      </div>
    </div>
  );
}
