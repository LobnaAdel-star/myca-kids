'use client';

import { LogOut, MailCheck, ShieldAlert } from 'lucide-react';
import Link from 'next/link';
import { Alert, Button } from '@/components/ui';
import type { Me } from '@/lib/api';
import { useSignOut } from '@/lib/session';
import { DeleteAccountSection } from './DeleteAccountSection';

export function SecurityPanel({ me }: { me: Me }) {
  const { signOut, isSigningOut } = useSignOut();

  return (
    <div className="flex min-w-0 flex-col gap-6 rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-6">
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-bold text-foreground">حالة الحساب</h2>

        {me.status === 'blocked' ? (
          <Alert variant="danger" title="الحساب موقوف">
            <span className="flex flex-wrap items-center gap-1.5">
              <ShieldAlert className="size-4 shrink-0" aria-hidden />
              تم إيقاف هذا الحساب. يمكنك مراجعة التفاصيل في{' '}
              <Link
                href="/account-suspended"
                className="font-medium text-primary underline-offset-4 hover:underline"
              >
                صفحة إيقاف الحساب
              </Link>
              .
            </span>
          </Alert>
        ) : me.status === 'unverified' ? (
          <Alert variant="info" title="البريد الإلكتروني غير مُوثّق">
            <span className="flex flex-wrap items-center gap-1.5">
              <MailCheck className="size-4 shrink-0" aria-hidden />
              لم يُوثّق بريدك الإلكتروني بعد. هذا لا يمنعك من استخدام حسابك أو حضور دوراتك —
              وسنتواصل معك عند تفعيل خاصية التوثيق.
            </span>
          </Alert>
        ) : (
          <p className="break-words text-sm text-muted-foreground">
            حسابك نشط. بريدك الإلكتروني الحالي هو {me.email}؛ يمكنك تغييره من تبويب «البيانات
            العامة»، وتغيير كلمة المرور من تبويب «كلمة المرور».
          </p>
        )}
      </section>

      <section className="flex flex-col gap-3 border-t border-border pt-6">
        <h2 className="text-lg font-bold text-foreground">تسجيل الخروج</h2>
        <p className="text-sm text-muted-foreground">
          ينهي جلستك على هذا الجهاز. إن كنت تشكّ في وصول شخص آخر إلى حسابك، فغيّر كلمة المرور
          من تبويب «كلمة المرور».
        </p>
        <Button
          variant="outline"
          size="sm"
          className="self-start"
          onClick={() => void signOut({ redirectTo: '/login' })}
          disabled={isSigningOut}
          aria-busy={isSigningOut}
        >
          <LogOut className="size-4" aria-hidden />
          {isSigningOut ? 'جارٍ تسجيل الخروج…' : 'تسجيل الخروج من هذا الجهاز'}
        </Button>
      </section>

      {me.status !== 'blocked' ? <DeleteAccountSection /> : null}
    </div>
  );
}
