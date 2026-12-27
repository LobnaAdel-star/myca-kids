import Link from 'next/link';
import type { Metadata } from 'next';
import { Container } from '@/components/layout';
import { Button } from '@/components/ui';

export const metadata: Metadata = {
  title: 'الصفحة غير موجودة',
  description: 'الرابط الذي فتحته لا يقابل أي صفحة على الموقع.',
};

export default function NotFound() {
  return (
    <Container className="flex min-h-[60vh] flex-col items-center justify-center gap-6 py-24 text-center">
      <span
        aria-hidden
        className="text-6xl font-extrabold leading-none text-secondary-100 sm:text-8xl"
      >
        404
      </span>
      <h1 className="text-3xl font-extrabold text-section-title sm:text-4xl">
        هذه الصفحة غير موجودة
      </h1>
      <p className="max-w-xl text-balance text-base leading-relaxed text-brand-300">
        الرابط الذي فتحته لا يقابل أي صفحة على الموقع، ربما تغيّر عنوانها أو حُذف المحتوى. ابدأ من
        الصفحة الرئيسية أو تصفّح الدورات المتاحة.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Button asChild size="lg">
          <Link href="/">العودة إلى الرئيسية</Link>
        </Button>
        <Button asChild size="lg" variant="outline" className="border-primary text-primary">
          <Link href="/courses">تصفّح الدورات</Link>
        </Button>
      </div>
    </Container>
  );
}
