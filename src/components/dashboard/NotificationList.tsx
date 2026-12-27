'use client';

import { Bell, BellOff, Check, CheckCheck, Trash2 } from 'lucide-react';
import Link from 'next/link';
import * as React from 'react';
import { Alert, Badge, Button, EmptyState, Skeleton, Spinner } from '@/components/ui';
import { isApiError, type Notification } from '@/lib/api';
import {
  useDeleteNotification,
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
} from '@/lib/api/queries';

const TYPE_LABELS: Record<string, string> = {
  signup: 'مرحباً بك',
  enrolment: 'تسجيل',
  course_approved: 'اعتماد دورة',
  course_rejected: 'رفض دورة',
  instructor_application: 'طلب تدريب',
  certificate_issued: 'شهادة',
  assignment_submitted: 'تسليم واجب',
  assignment_graded: 'تقييم واجب',
  assignment_returned: 'واجب مُعاد',
};

const STUDENT_ASSIGNMENT_TYPES = new Set(['assignment_graded', 'assignment_returned']);

function idFrom(value: unknown): string | null {
  return typeof value === 'number' || (typeof value === 'string' && value !== '') ? String(value) : null;
}

function deepLink(notification: Notification): string | null {
  if (notification.type === 'assignment_submitted') {
    const submissionId = idFrom(notification.data.submission_id);
    return submissionId ? `/instructor/submissions/${encodeURIComponent(submissionId)}` : null;
  }
  const courseId = notification.data.course_id;
  if (typeof courseId === 'number' || typeof courseId === 'string') {
    return `/courses/${encodeURIComponent(String(courseId))}`;
  }
  if (notification.type === 'certificate_issued') return '/profile/certificates';
  if (notification.type === 'instructor_application') return '/profile/settings';
  return null;
}

function formatWhen(iso: string): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('ar-EG-u-nu-latn', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function NotificationList() {
  const [page, setPage] = React.useState(1);
  const [unreadOnly, setUnreadOnly] = React.useState(false);

  const query = useNotifications(page, unreadOnly);
  const markRead = useMarkNotificationRead();
  const markAll = useMarkAllNotificationsRead();
  const remove = useDeleteNotification();

  const notifications = query.data?.data ?? [];
  const unreadCount = query.data?.unreadCount ?? 0;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col items-start gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant={unreadOnly ? 'outline' : 'primary'}
            size="sm"
            onClick={() => {
              setUnreadOnly(false);
              setPage(1);
            }}
          >
            الكل
          </Button>
          <Button
            variant={unreadOnly ? 'primary' : 'outline'}
            size="sm"
            onClick={() => {
              setUnreadOnly(true);
              setPage(1);
            }}
          >
            غير المقروءة
            {unreadCount > 0 && (
              <Badge variant="danger" className="ms-1">
                {unreadCount.toLocaleString('ar-EG-u-nu-latn')}
              </Badge>
            )}
          </Button>
        </div>

        {unreadCount > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => markAll.mutate()}
            disabled={markAll.isPending}
            aria-busy={markAll.isPending}
          >
            {markAll.isPending ? <Spinner size="sm" /> : <CheckCheck className="size-4" aria-hidden />}
            تحديد الكل كمقروء
          </Button>
        )}
      </div>

      {query.isPending ? (
        <div className="flex flex-col gap-3">
          <Skeleton className="h-20 w-full rounded-xl" />
          <Skeleton className="h-20 w-full rounded-xl" />
          <Skeleton className="h-20 w-full rounded-xl" />
        </div>
      ) : query.isError ? (
        <Alert variant="danger" title="تعذّر تحميل الإشعارات">
          {isApiError(query.error) ? query.error.userMessage : 'أعد المحاولة بعد قليل.'}
        </Alert>
      ) : notifications.length === 0 ? (
        <EmptyState
          icon={unreadOnly ? <BellOff /> : <Bell />}
          title={unreadOnly ? 'لا توجد إشعارات غير مقروءة' : 'لا توجد إشعارات'}
          description={
            unreadOnly
              ? 'اطّلعت على كل إشعاراتك. أحسنت!'
              : 'ستظهر هنا إشعاراتك عن الدورات والشهادات وحالة حسابك.'
          }
        />
      ) : (
        <ul className="flex flex-col gap-3">
          {notifications.map((notification) => {
            const href = deepLink(notification);
            const label = TYPE_LABELS[notification.type] ?? notification.type;
            return (
              <li
                key={notification.id}
                className={`flex flex-col gap-2 rounded-xl border p-4 ${
                  notification.isRead ? 'border-border bg-card' : 'border-primary/40 bg-info-subtle'
                }`}
              >
                <div className="flex flex-col items-start gap-2 sm:flex-row sm:flex-wrap sm:justify-between">
                  <div className="flex min-w-0 flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {!notification.isRead && (
                        <span
                          className="size-2 shrink-0 rounded-full bg-primary"
                          aria-label="غير مقروء"
                        />
                      )}
                      <h3 className="break-words font-semibold text-foreground">{notification.title}</h3>
                      {label && <Badge variant="neutral">{label}</Badge>}
                    </div>
                    {notification.body && (
                      <p className="break-words text-sm text-muted-foreground">{notification.body}</p>
                    )}
                    <p className="text-xs text-muted-foreground">
                      {formatWhen(notification.createdAt)}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1 self-end sm:self-auto">
                    {!notification.isRead && (
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label="تحديد كمقروء"
                        onClick={() => markRead.mutate(notification.id)}
                      >
                        <Check className="size-4" aria-hidden />
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label="حذف الإشعار"
                      onClick={() => remove.mutate(notification.id)}
                      disabled={remove.isPending}
                    >
                      <Trash2 className="size-4" aria-hidden />
                    </Button>
                  </div>
                </div>

                {STUDENT_ASSIGNMENT_TYPES.has(notification.type) ? (
                  <AssignmentLessonLink
                    courseSlug={
                      typeof notification.data.course_slug === 'string'
                        ? notification.data.course_slug
                        : null
                    }
                    lessonId={idFrom(notification.data.lesson_id)}
                    onOpen={() => markRead.mutate(notification.id)}
                  />
                ) : (
                  href && (
                    <Button asChild variant="outline" size="sm" className="self-start">
                      <Link href={href} onClick={() => markRead.mutate(notification.id)}>
                        عرض التفاصيل
                      </Link>
                    </Button>
                  )
                )}
              </li>
            );
          })}
        </ul>
      )}

      {(query.data?.hasMore || page > 1) && (
        <div className="flex items-center justify-center gap-3">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            السابق
          </Button>
          <span className="text-sm text-muted-foreground">
            صفحة {page.toLocaleString('ar-EG-u-nu-latn')}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={!query.data?.hasMore}
            onClick={() => setPage((p) => p + 1)}
          >
            التالي
          </Button>
        </div>
      )}
    </div>
  );
}

function AssignmentLessonLink({
  courseSlug,
  lessonId,
  onOpen,
}: {
  courseSlug: string | null;
  lessonId: string | null;
  onOpen: () => void;
}) {
  if (!courseSlug || !lessonId) return null;

  return (
    <Button asChild variant="outline" size="sm" className="self-start">
      <Link
        href={`/learn/${encodeURIComponent(courseSlug)}/${encodeURIComponent(lessonId)}`}
        onClick={onOpen}
      >
        عرض الواجب
      </Link>
    </Button>
  );
}
