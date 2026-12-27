'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import * as React from 'react';
import { useForm } from 'react-hook-form';
import { errorId, Field, hintId, PasswordInput } from '@/components/auth';
import { Alert, Button } from '@/components/ui';
import { changePassword, isApiError } from '@/lib/api';
import { sessionHttp } from '@/lib/session';
import { changePasswordSchema, type ChangePasswordValues } from './schemas';

export function ChangePasswordForm() {
  const [submitError, setSubmitError] = React.useState<string | null>(null);
  const [saved, setSaved] = React.useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    mode: 'onTouched',
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });

  async function onSubmit(values: ChangePasswordValues) {
    setSubmitError(null);
    setSaved(false);
    try {
      await changePassword(sessionHttp, {
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      });
      reset({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setSaved(true);
    } catch (e) {
      setSubmitError(
        isApiError(e) ? e.userMessage : 'تعذّر تغيير كلمة المرور الآن. يرجى المحاولة مرة أخرى.',
      );
    }
  }

  return (
    <div className="min-w-0 rounded-2xl border border-border bg-card p-4 text-start shadow-sm sm:p-6">
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5">
        {submitError && (
          <Alert variant="danger" title="تعذّر تغيير كلمة المرور">
            {submitError}
          </Alert>
        )}
        {saved && (
          <Alert variant="success" title="غيّرنا كلمة المرور">
            استخدم كلمة المرور الجديدة في المرة القادمة. قد يُطلب منك تسجيل الدخول من جديد على
            أجهزتك الأخرى.
          </Alert>
        )}

        <Field
          id="settings-current-password"
          label="كلمة المرور الحالية"
          error={errors.currentPassword?.message}
          required
        >
          <PasswordInput
            id="settings-current-password"
            autoComplete="current-password"
            aria-invalid={errors.currentPassword ? true : undefined}
            aria-describedby={
              errors.currentPassword ? errorId('settings-current-password') : undefined
            }
            disabled={isSubmitting}
            {...register('currentPassword')}
          />
        </Field>

        <Field
          id="settings-new-password"
          label="كلمة المرور الجديدة"
          error={errors.newPassword?.message}
          hint="8 أحرف على الأقل."
          required
        >
          <PasswordInput
            id="settings-new-password"
            autoComplete="new-password"
            aria-invalid={errors.newPassword ? true : undefined}
            aria-describedby={
              errors.newPassword
                ? errorId('settings-new-password')
                : hintId('settings-new-password')
            }
            disabled={isSubmitting}
            {...register('newPassword')}
          />
        </Field>

        <Field
          id="settings-confirm-password"
          label="تأكيد كلمة المرور"
          error={errors.confirmPassword?.message}
          required
        >
          <PasswordInput
            id="settings-confirm-password"
            autoComplete="new-password"
            aria-invalid={errors.confirmPassword ? true : undefined}
            aria-describedby={errors.confirmPassword ? errorId('settings-confirm-password') : undefined}
            disabled={isSubmitting}
            {...register('confirmPassword')}
          />
        </Field>

        <div>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'جارٍ الحفظ…' : 'حفظ التفاصيل'}
          </Button>
        </div>
      </form>
    </div>
  );
}
