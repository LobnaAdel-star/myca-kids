'use client';

import { UserPlus, LogIn, MailCheck } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import * as React from 'react';
import { LoginForm, RegisterForm } from '@/components/auth';
import { Alert, Button, Spinner, Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui';
import { trackSignUp } from '@/lib/analytics';
import { clientHttp } from '@/lib/api/http';
import { isApiError, signUpWithPasswordSetup } from '@/lib/api';
import { clearSignupPrefill, readSignupPrefill, sessionStore, type SignupPrefill } from '@/lib/landing/signupPrefill';
import { useInvalidateMe } from '@/lib/session';
import { cn } from '@/lib/utils/cn';

const CHECKOUT_RETURN_URL = '/checkout';

const EMAIL_TAKEN_NOTICE = 'هذا البريد مسجّل لدينا بالفعل. ادخل بكلمة المرور، أو اطلب رابطًا لتعيينها من «نسيت كلمة المرور».';
const QUICK_ACCOUNT_FAILED = 'تعذّر إنشاء حسابك تلقائيًا. أكمل إنشاءه من هنا وسلّتك محفوظة.';

type Mode = 'quick' | 'login' | 'register';

export interface CheckoutAuthStepProps {
  className?: string;
}

export function CheckoutAuthStep({ className }: CheckoutAuthStepProps) {
  const [prefill] = React.useState(() => readSignupPrefill(sessionStore()));
  const [mode, setMode] = React.useState<Mode>(prefill ? 'quick' : 'login');
  const [notice, setNotice] = React.useState<string | null>(null);

  function fallBack(next: Exclude<Mode, 'quick'>, message: string) {
    setNotice(message);
    setMode(next);
  }

  return (
    <section className={cn('flex flex-col gap-4', className)} aria-labelledby="checkout-account">
      <div className="flex flex-col gap-1">
        <h2 id="checkout-account" className="text-lg font-bold text-foreground">
          الحساب
        </h2>
        <p className="text-sm text-muted-foreground">
          {mode === 'quick'
            ? 'خطوة أخيرة قبل الدفع: نُنشئ لك حسابًا ببيانات تسجيلك لتتابع منه طلبك ودورتك.'
            : 'الطلب يُنشأ باسم حسابك. سجّل الدخول أو أنشئ حساباً جديداً من هنا — سلّتك محفوظة ولن تفقدها.'}
        </p>
      </div>

      {mode === 'quick' && prefill ? (
        <QuickAccount
          prefill={prefill}
          onEmailTaken={() => fallBack('login', EMAIL_TAKEN_NOTICE)}
          onUnavailable={() => fallBack('register', QUICK_ACCOUNT_FAILED)}
          onChooseLogin={() => setMode('login')}
          onChoosePassword={() => setMode('register')}
        />
      ) : (
        <>
          {notice && (
            <Alert variant="info" title="تنبيه">
              {notice}
            </Alert>
          )}
          <Tabs value={mode} onValueChange={(value) => setMode(value as Mode)}>
            <TabsList className="w-full">
              <TabsTrigger value="login" className="flex-1 gap-2">
                <LogIn className="size-4" aria-hidden />
                تسجيل الدخول
              </TabsTrigger>
              <TabsTrigger value="register" className="flex-1 gap-2">
                <UserPlus className="size-4" aria-hidden />
                إنشاء حساب
              </TabsTrigger>
            </TabsList>

            <TabsContent value="login" className="pt-4">
              <LoginForm returnUrl={CHECKOUT_RETURN_URL} initialIdentifier={prefill?.email} />
            </TabsContent>
            <TabsContent value="register" className="pt-4">
              <RegisterForm
                returnUrl={CHECKOUT_RETURN_URL}
                initialValues={prefill ? { email: prefill.email, phone: prefill.phone } : undefined}
                profile={prefill ? { firstName: prefill.firstName, lastName: prefill.lastName } : undefined}
              />
            </TabsContent>
          </Tabs>
        </>
      )}
    </section>
  );
}

interface QuickAccountProps {
  prefill: SignupPrefill;
  onEmailTaken: () => void;
  onUnavailable: () => void;
  onChooseLogin: () => void;
  onChoosePassword: () => void;
}

function QuickAccount({ prefill, onEmailTaken, onUnavailable, onChooseLogin, onChoosePassword }: QuickAccountProps) {
  const router = useRouter();
  const invalidateMe = useInvalidateMe();
  const [working, setWorking] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function createAccount() {
    setError(null);
    setWorking(true);
    try {
      const result = await signUpWithPasswordSetup(clientHttp, prefill);
      if (!result.signedIn) {
        onUnavailable();
        return;
      }
      trackSignUp('email');
      clearSignupPrefill(sessionStore());
      await invalidateMe();
      router.refresh();
    } catch (err) {
      if (isApiError(err) && err.status === 422 && err.fieldError('email')) {
        onEmailTaken();
        return;
      }
      if (isApiError(err) && (err.status === 422 || err.status === 403)) {
        onUnavailable();
        return;
      }
      setError('تعذّر إنشاء حسابك الآن. يرجى إعادة المحاولة.');
    } finally {
      setWorking(false);
    }
  }

  return (
    <div className="flex flex-col gap-4 rounded-xl border border-border bg-muted/40 p-4">
      {error && (
        <Alert variant="danger" title="فشل إنشاء الحساب">
          {error}
        </Alert>
      )}

      <dl className="grid gap-2 text-sm">
        <div className="flex flex-wrap justify-between gap-2">
          <dt className="text-muted-foreground">البريد الإلكتروني</dt>
          <dd className="font-semibold text-foreground" dir="ltr">
            {prefill.email}
          </dd>
        </div>
        <div className="flex flex-wrap justify-between gap-2">
          <dt className="text-muted-foreground">رقم الهاتف</dt>
          <dd className="font-semibold text-foreground" dir="ltr">
            {prefill.phone}
          </dd>
        </div>
      </dl>

      <p className="flex items-start gap-2 text-sm text-muted-foreground">
        <MailCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
        <span>لا تحتاج كلمة مرور الآن: نرسل إلى بريدك رابطًا تختار منه كلمة المرور وقتما تشاء.</span>
      </p>

      <Button type="button" size="lg" block disabled={working} onClick={createAccount} className="font-semibold">
        {working ? (
          <>
            <Spinner size="sm" className="text-current" /> جارٍ تجهيز حسابك…
          </>
        ) : (
          'إنشاء الحساب والمتابعة للدفع'
        )}
      </Button>

      <p className="text-xs leading-relaxed text-muted-foreground">
        بالمتابعة توافق على{' '}
        <Link href="/terms" className="font-semibold text-primary underline underline-offset-4">
          شروط الخدمة
        </Link>{' '}
        و{' '}
        <Link href="/privacy" className="font-semibold text-primary underline underline-offset-4">
          سياسة الخصوصية
        </Link>
        .
      </p>

      <div className="flex flex-wrap justify-between gap-2 text-sm">
        <button type="button" className="font-semibold text-primary underline underline-offset-4" onClick={onChooseLogin}>
          لديّ حساب بالفعل
        </button>
        <button type="button" className="text-muted-foreground underline underline-offset-4" onClick={onChoosePassword}>
          أفضّل اختيار كلمة المرور الآن
        </button>
      </div>
    </div>
  );
}
