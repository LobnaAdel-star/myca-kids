'use client';

import Link from 'next/link';
import { RotateCcw } from 'lucide-react';
import { Container } from '@/components/layout';
import { Button } from '@/components/ui';

interface ErrorPageProps {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}

export default function ErrorPage({ error, unstable_retry }: ErrorPageProps) {
  return (
    <Container className="flex min-h-[60vh] flex-col items-center justify-center gap-6 py-24 text-center">
      <h1 className="text-3xl font-extrabold text-section-title sm:text-4xl">
        توقّف تحميل هذه الصفحة
      </h1>
      <p className="max-w-xl text-balance text-base leading-relaxed text-brand-300">
        حدث خطأ أثناء عرض المحتوى. أعد المحاولة الآن — فإن تكرّر الخطأ، عد إلى الصفحة الرئيسية
        وتواصل مع فريق الدعم مع ذكر رمز الخطأ أدناه.
      </p>
      {error.digest && (
        <p className="text-sm text-muted-foreground">
          رمز الخطأ: <span dir="ltr" className="font-mono">{error.digest}</span>
        </p>
      )}
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Button size="lg" onClick={() => unstable_retry()}>
          <RotateCcw className="size-5" aria-hidden />
          أعد المحاولة
        </Button>
        <Button asChild size="lg" variant="outline" className="border-primary text-primary">
          <Link href="/">العودة إلى الرئيسية</Link>
        </Button>
      </div>
    </Container>
  );
}
