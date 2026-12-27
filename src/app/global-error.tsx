'use client';

import { Container } from '@/components/layout';
import { Button } from '@/components/ui';
import { cairo } from './fonts';
import './globals.css';

interface GlobalErrorProps {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}

export default function GlobalError({ error, unstable_retry }: GlobalErrorProps) {
  return (
    <html lang="ar" dir="rtl" className={`${cairo.variable} h-full`}>
      <body className="flex min-h-full flex-col bg-background text-foreground antialiased">
        <title>تعذّر تحميل الموقع - My-Communication</title>
        <Container
          as="main"
          className="flex flex-1 flex-col items-center justify-center gap-6 py-24 text-center"
        >
          <h1 className="text-3xl font-extrabold text-section-title sm:text-4xl">
            تعذّر تحميل الموقع
          </h1>
          <p className="max-w-xl text-balance text-base leading-relaxed text-brand-300">
            حدث خطأ عام أوقف عرض الصفحة بالكامل. أعد المحاولة الآن، فإن استمر الخطأ حدّث الصفحة بعد
            دقائق أو تواصل مع فريق الدعم مع ذكر رمز الخطأ أدناه.
          </p>
          {error.digest && (
            <p className="text-sm text-muted-foreground">
              رمز الخطأ: <span dir="ltr" className="font-mono">{error.digest}</span>
            </p>
          )}
          <Button size="lg" onClick={() => unstable_retry()}>
            أعد المحاولة
          </Button>
        </Container>
      </body>
    </html>
  );
}
