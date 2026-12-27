'use client';

import { Alert, Checkbox, Skeleton } from '@/components/ui';
import { isApiError } from '@/lib/api';
import { useNotificationSettings, useUpdateNotificationSettings } from '@/lib/api/queries';

const TYPE_LABELS: Record<string, { label: string; description: string }> = {
  signup: {
    label: 'الترحيب بالحساب الجديد',
    description: 'رسالة ترحيب عند إنشاء الحساب.',
  },
  enrolment: {
    label: 'التسجيل في الدورات',
    description: 'عند تسجيلك في دورة جديدة أو منحك الوصول إليها.',
  },
  course_approved: {
    label: 'اعتماد دوراتك',
    description: 'للمدرّبين: عند اعتماد دورة قدّمتها للمراجعة.',
  },
  course_rejected: {
    label: 'رفض دوراتك',
    description: 'للمدرّبين: عند رفض دورة، مع سبب الرفض.',
  },
  instructor_application: {
    label: 'طلب الانضمام كمدرّب',
    description: 'تحديثات حالة طلبك للانضمام كمدرّب.',
  },
  certificate_issued: {
    label: 'إصدار الشهادات',
    description: 'عند استحقاقك شهادة بعد إكمال دورة.',
  },
};

export function NotificationSettingsPanel() {
  const query = useNotificationSettings();
  const update = useUpdateNotificationSettings();

  if (query.isPending) {
    return (
      <div className="flex flex-col gap-3">
        <Skeleton className="h-14 w-full rounded-xl" />
        <Skeleton className="h-14 w-full rounded-xl" />
        <Skeleton className="h-14 w-full rounded-xl" />
      </div>
    );
  }

  if (query.isError) {
    return (
      <Alert variant="danger" title="تعذّر تحميل إعدادات الإشعارات">
        {isApiError(query.error) ? query.error.userMessage : 'أعد المحاولة بعد قليل.'}
      </Alert>
    );
  }

  const settings = query.data ?? {};
  const keys = Object.keys(settings);

  if (keys.length === 0) {
    return (
      <Alert variant="info" title="لا توجد إعدادات">
        لم يُعرّف الخادم أي أنواع إشعارات قابلة للضبط بعد.
      </Alert>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {update.isError && (
        <Alert variant="danger" title="تعذّر حفظ الإعداد">
          {isApiError(update.error) ? update.error.userMessage : 'أعد المحاولة بعد قليل.'}
        </Alert>
      )}

      <ul className="flex flex-col gap-2">
        {keys.map((type) => {
          const meta = TYPE_LABELS[type];
          const checked = settings[type];
          return (
            <li
              key={type}
              className="flex items-start gap-3 rounded-xl border border-border bg-card p-4"
            >
              <Checkbox
                id={`notif-${type}`}
                checked={checked}
                disabled={update.isPending}
                onCheckedChange={(next) => update.mutate({ [type]: next === true })}
              />
              <label htmlFor={`notif-${type}`} className="flex min-w-0 flex-col gap-0.5">
                <span className="font-medium text-foreground">{meta?.label ?? type}</span>
                {meta?.description && (
                  <span className="text-sm text-muted-foreground">{meta.description}</span>
                )}
              </label>
            </li>
          );
        })}
      </ul>

      <p className="text-xs text-muted-foreground">
        تُطبَّق هذه الإعدادات على الإشعارات داخل المنصة. إشعارات الهاتف غير مفعّلة بعد.
      </p>
    </div>
  );
}
