'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { KeyRound, Link2 } from 'lucide-react';
import Link from 'next/link';
import * as React from 'react';
import { useForm } from 'react-hook-form';
import { Alert, Button, Spinner } from '@/components/ui';
import { clientHttp } from '@/lib/api/http';
import { isApiError, resetPassword, validateResetToken } from '@/lib/api';
import { endSession } from '@/lib/session';
import { errorId, Field, hintId } from './Field';
import { expiresInMessage, rateLimitMessage } from './messages';
import { PasswordInput } from './PasswordInput';
import { RESET_TOKEN_PATTERN, resetPasswordSchema, type ResetPasswordValues } from './schemas';

export function ResetPasswordForm({ token, email }: { token: string; email: string }) {
  const linkLooksValid = RESET_TOKEN_PATTERN.test(token) && email.length > 0;
  const [linkDied, setLinkDied] = React.useState(false);
  const [submitError, setSubmitError] = React.useState<string | null>(null);

  const validation = useQuery({
    queryKey: ['reset-token', email, token],
    queryFn: () => validateResetToken(clientHttp, token, email),
    enabled: linkLooksValid,
    retry: false,
    staleTime: Infinity,
    gcTime: 0,
  });

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    mode: 'onTouched',
    defaultValues: { password: '', confirmPassword: '' },
  });

  async function onSubmit(values: ResetPasswordValues) {
    setSubmitError(null);
    try {
      await resetPassword(clientHttp, values.password, token, email);
      await endSession('password-reset');
    } catch (err) {
      if (!isApiError(err)) {
        setSubmitError('تعذّر تحديث كلمة المرور الآن. حاول مرة أخرى بعد قليل.');
        return;
      }
      if (err.kind === 'rate_limited') {
        setSubmitError(rateLimitMessage(err.retryAfter));
        return;
      }
      if (err.kind === 'expired' || err.status === 403) {
        setLinkDied(true);
        return;
      }
      if (err.status === 400 && err.code !== 'PASSWORD_TOO_SHORT' && err.code !== 'PASSWORD_BREACHED') {
        setLinkDied(true);
        return;
      }
      setSubmitError(err.userMessage);
    }
  }

  if (!linkLooksValid || linkDied) return <ExpiredLink />;

  if (validation.isPending) {
    return (
      <div className="flex flex-col items-center gap-3 py-8 text-sm text-muted-foreground">
        <Spinner size="md" label="جارٍ التحقق من الرابط" />
        جارٍ التحقق من الرابط…
      </div>
    );
  }

  if (validation.isError || !validation.data.valid) return <ExpiredLink />;

  const expiryHint = expiresInMessage(validation.data.expiresAt);
  const { userLogin } = validation.data;

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5">
      {submitError && (
        <Alert variant="danger" title="تعذّر تحديث كلمة المرور">
          {submitError}
        </Alert>
      )}

      <Alert variant="info" title="اختر كلمة مرور جديدة">
        <p>
          {userLogin
            ? `أنت تعيّن كلمة مرور جديدة لحساب ${userLogin}.`
            : 'أنت تعيّن كلمة مرور جديدة لحسابك.'}{' '}
          سننهي كل الجلسات المفتوحة على أجهزتك بعد الحفظ، ثم تسجّل الدخول من جديد.
        </p>
        {expiryHint && <p className="mt-1">{expiryHint}</p>}
      </Alert>

      <Field
        id="reset-password"
        label="كلمة المرور الجديدة"
        error={errors.password?.message}
        hint="8 أحرف على الأقل."
      >
        <PasswordInput
          id="reset-password"
          autoComplete="new-password"
          aria-invalid={errors.password ? true : undefined}
          aria-describedby={errors.password ? errorId('reset-password') : hintId('reset-password')}
          disabled={isSubmitting}
          {...register('password')}
        />
      </Field>

      <Field
        id="reset-confirm"
        label="تأكيد كلمة المرور"
        error={errors.confirmPassword?.message}
      >
        <PasswordInput
          id="reset-confirm"
          autoComplete="new-password"
          aria-invalid={errors.confirmPassword ? true : undefined}
          aria-describedby={errors.confirmPassword ? errorId('reset-confirm') : undefined}
          disabled={isSubmitting}
          {...register('confirmPassword')}
        />
      </Field>

      <Button type="submit" size="lg" block disabled={isSubmitting} className="mt-3 font-semibold">
        {isSubmitting ? (
          <>
            <Spinner size="sm" className="text-current" /> جارٍ الحفظ…
          </>
        ) : (
          <>
            <KeyRound className="size-4" aria-hidden />
            احفظ كلمة المرور الجديدة
          </>
        )}
      </Button>
    </form>
  );
}

function ExpiredLink() {
  return (
    <div className="flex flex-col gap-4">
      <Alert variant="warning" title="انتهت صلاحية هذا الرابط">
        <p>
          روابط إعادة التعيين صالحة لفترة قصيرة وتُستخدم مرة واحدة فقط. اطلب رابطاً جديداً وسنرسله
          إلى بريدك خلال دقائق.
        </p>
      </Alert>

      <Button asChild block>
        <Link href="/forgot-password">
          <Link2 className="size-4" aria-hidden />
          اطلب رابطاً جديداً
        </Link>
      </Button>
      <Button asChild block variant="outline">
        <Link href="/login">العودة إلى تسجيل الدخول</Link>
      </Button>
    </div>
  );
}
