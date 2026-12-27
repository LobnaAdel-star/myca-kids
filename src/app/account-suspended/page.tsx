import { LifeBuoy, ShieldAlert } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { LogoutButton } from '@/components/dashboard/LogoutButton';
import { Container } from '@/components/layout';
import { Alert, Button } from '@/components/ui';
import { getMe, isApiError, type BlockedDetails } from '@/lib/api';
import { serverHttp } from '@/lib/api/http.server';
import { kidsCoursesHref, kidsPath } from '@/lib/kids/routing';

export const metadata: Metadata = {
  title: 'الحساب موقوف',
  robots: { index: false, follow: false },
};

export default async function AccountSuspendedPage() {
  let blocked: BlockedDetails | null = null;
  let lifted = false;

  try {
    await getMe(serverHttp);
    lifted = true;
  } catch (e) {
    if (isApiError(e) && e.isBlocked) {
      blocked = e.blocked;
    }
  }

  const blockedAt = blocked?.blockedAt
    ? new Date(blocked.blockedAt).toLocaleDateString('ar-EG-u-nu-latn', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : null;

  return (
    <div dir="rtl" className="flex flex-1 flex-col">
      <Container className="flex flex-col items-center gap-6 py-10 sm:py-12">
        <h1 className="text-center text-3xl font-extrabold text-section-title">
          {lifted ? 'حالة الحساب' : 'حسابك موقوف حالياً'}
        </h1>

        {lifted ? (
          <Alert variant="success" title="حسابك يعمل بشكل طبيعي" className="w-full max-w-xl">
            لا يوجد إيقاف على حسابك حالياً. يمكنك متابعة التعلّم من حيث توقّفت.
          </Alert>
        ) : (
          <div className="flex w-full max-w-xl flex-col gap-4">
            <Alert variant="danger" title="تم إيقاف الحساب">
              <span className="flex items-start gap-2">
                <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
                <span className="flex flex-col gap-2">
                  <span>
                    أُوقف هذا الحساب{blockedAt ? ` بتاريخ ${blockedAt}` : ''}. لا يؤثّر ذلك على
                    تصفّح الموقع، لكنه يمنع الوصول إلى دوراتك وبياناتك.
                  </span>
                  {blocked?.reason && (
                    <span className="rounded-lg bg-background/60 px-3 py-2">
                      <strong className="font-semibold">السبب:</strong> {blocked.reason}
                    </span>
                  )}
                </span>
              </span>
            </Alert>

            <Alert variant="info" title="ماذا بعد؟" hideIcon>
              <ol className="flex list-inside list-decimal flex-col gap-1.5">
                <li>تواصل مع الدعم الفني موضّحاً رقم حسابك وسبب اعتراضك إن وُجد.</li>
                <li>
                  بمجرد رفع الإيقاف يعود حسابك للعمل فوراً — لا حاجة لتسجيل الدخول من جديد،
                  يكفي تحديث الصفحة.
                </li>
              </ol>
            </Alert>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-center gap-3">
          <Button asChild>
            <Link href={kidsPath('/contact')}>
              <LifeBuoy className="size-4" aria-hidden />
              تواصل مع الدعم
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href={kidsCoursesHref()}>تصفّح الدورات</Link>
          </Button>
          <LogoutButton />
        </div>
      </Container>
    </div>
  );
}
