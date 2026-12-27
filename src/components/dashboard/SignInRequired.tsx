import { Lock } from 'lucide-react';
import Link from 'next/link';
import { Container } from '@/components/layout';
import { Button, EmptyState } from '@/components/ui';

export function SignInRequired() {
  return (
    <Container dir="rtl" className="flex flex-1 items-center justify-center py-16">
      <EmptyState
        icon={<Lock />}
        title="سجّل الدخول لعرض تعلّمك"
        description="دوراتك وتقدّمك وعضوياتك وشهاداتك محفوظة في حسابك. سجّل الدخول أو أنشئ حسابًا للمتابعة."
        action={
          <div className="flex flex-wrap justify-center gap-2">
            <Button asChild>
              <Link href="/login">تسجيل الدخول</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/register">إنشاء حساب</Link>
            </Button>
          </div>
        }
      />
    </Container>
  );
}
