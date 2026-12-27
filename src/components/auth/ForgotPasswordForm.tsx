'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { MailCheck } from 'lucide-react';
import Link from 'next/link';
import * as React from 'react';
import { useForm } from 'react-hook-form';
import { Alert, Button, Input, Spinner } from '@/components/ui';
import { clientHttp } from '@/lib/api/http';
import { isApiError, requestPasswordReset } from '@/lib/api';
import { errorId, Field, hintId } from './Field';
import { rateLimitMessage } from './messages';
import { forgotPasswordSchema, type ForgotPasswordValues } from './schemas';

export function ForgotPasswordForm() {
  const [sentTo, setSentTo] = React.useState<string | null>(null);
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
      await requestPasswordReset(clientHttp, values.email);
      setSentTo(values.email);
    } catch (err) {
      if (isApiError(err) && err.kind === 'rate_limited') {
        setSubmitError(rateLimitMessage(err.retryAfter));
        return;
      }
      setSubmitError(
        isApiError(err) ? err.userMessage : 'تعذّر إرسال الرابط الآن. حاول مرة أخرى بعد قليل.',
      );
    }
  }

  if (sentTo !== null) {
    return (
      <div className="flex flex-col gap-4">
        <Alert variant="success" title="أرسلنا الرابط إن كان لديك حساب">
          <p>
            إذا كان{' '}
            <span dir="ltr" className="font-medium text-foreground">
              {sentTo}
            </span>{' '}
            مرتبطاً بحساب لدينا، فستصلك رسالة تحتوي على رابط لتعيين كلمة مرور جديدة.
          </p>
          <p className="mt-2">
            افتح الرابط من بريدك لإكمال العملية. إن لم تصلك الرسالة خلال دقائق، تحقّق من مجلد
            الرسائل غير المرغوب فيها.
          </p>
        </Alert>

        <div className="flex flex-col gap-2">
          <Button asChild block>
            <Link href="/login">
              <MailCheck className="size-4" aria-hidden />
              العودة إلى تسجيل الدخول
            </Link>
          </Button>
          <Button
            type="button"
            block
            variant="outline"
            onClick={() => {
              setSentTo(null);
              setSubmitError(null);
            }}
          >
            استخدام بريد إلكتروني آخر
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5">
      {submitError && (
        <Alert variant="danger" title="تعذّر إرسال الرابط">
          {submitError}
        </Alert>
      )}

      <Field
        id="forgot-email"
        label="البريد الإلكتروني"
        error={errors.email?.message}
        hint="سنرسل رابط تعيين كلمة المرور إلى هذا البريد."
      >
        <Input
          id="forgot-email"
          type="email"
          autoComplete="email"
          aria-invalid={errors.email ? true : undefined}
          aria-describedby={errors.email ? errorId('forgot-email') : hintId('forgot-email')}
          disabled={isSubmitting}
          {...register('email')}
        />
      </Field>

      <Button type="submit" size="lg" block disabled={isSubmitting} className="mt-3 font-semibold">
        {isSubmitting ? (
          <>
            <Spinner size="sm" className="text-current" /> جارٍ الإرسال…
          </>
        ) : (
          'أرسل رابط إعادة التعيين'
        )}
      </Button>
    </form>
  );
}
