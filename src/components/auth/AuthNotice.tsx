import { Alert } from '@/components/ui';
import type { LoginNotice } from './notice';

const NOTICE_COPY: Record<
  LoginNotice,
  { variant: 'info' | 'success' | 'warning'; title: string; body: string }
> = {
  'device-limit': {
    variant: 'warning',
    title: 'سجّلنا خروجك من هذا الجهاز',
    body: 'تم تسجيل الدخول إلى حسابك من جهاز آخر، ويسمح النظام بجلسة واحدة في كل مرة. سجّل الدخول من جديد لمتابعة التعلّم من هنا.',
  },
  'session-expired': {
    variant: 'warning',
    title: 'انتهت جلستك',
    body: 'انتهت صلاحية جلستك لأسباب أمنية. سجّل الدخول مرة أخرى للمتابعة من حيث توقفت.',
  },
  'password-reset': {
    variant: 'success',
    title: 'حدّثنا كلمة المرور',
    body: 'سجّل الدخول بكلمة المرور الجديدة. أنهينا كل الجلسات المفتوحة على أجهزتك الأخرى لحماية حسابك.',
  },
  registered: {
    variant: 'success',
    title: 'أنشأنا حسابك',
    body: 'سجّل الدخول ببريدك الإلكتروني وكلمة المرور التي اخترتها لبدء التعلّم.',
  },
};

export function AuthNotice({ notice }: { notice: LoginNotice }) {
  const copy = NOTICE_COPY[notice];
  return (
    <Alert variant={copy.variant} title={copy.title} className="mb-6">
      {copy.body}
    </Alert>
  );
}
