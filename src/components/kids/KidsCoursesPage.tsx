import Image from 'next/image';
import Link from 'next/link';
import { Button, EmptyState } from '@/components/ui';
import type { CourseSummary } from '@/lib/api';
import { Price } from '@/lib/currency';
import { kidsMessages } from '@/lib/kids/messages';
import { kidsCourseHref, kidsCoursesHref, kidsPath } from '@/lib/kids/routing';

const copy = {
  eyebrow: 'مجموعة المستكشفين الصغار',
  title: 'اكتشفوا ما يثير فضولهم',
  ctaTitle: 'اكتشافهم الكبير القادم يبدأ بخطوة صغيرة.',
  ctaBody: 'اعثروا على نقطة البداية المناسبة لمستكشفكم الصغير.',
  contact: 'تواصلوا معنا',
};

const tones = ['bg-[var(--bg-yellow-soft)]', 'bg-[var(--bg-purple-soft)]', 'bg-[var(--bg-brand-soft)]'];

export function KidsCoursesPage({ courses }: { courses: CourseSummary[] }) {
  const m = kidsMessages;

  return (
    <div className="flex flex-1 flex-col bg-[var(--bg-surface)]">
      <div className="mx-auto flex w-full max-w-[1312px] flex-col gap-12 px-4 py-12 md:px-6 lg:px-8 min-[1440px]:px-4">
        <section aria-labelledby="kids-catalogue-heading" className="flex flex-col gap-6">
          <header className="flex max-w-[48rem] flex-col gap-3">
            <p className="text-sm font-bold text-[var(--text-brand)]">{copy.eyebrow}</p>
            <h1 id="kids-catalogue-heading" className="text-[length:var(--font-size-h1)] leading-tight font-extrabold">
              {copy.title}
            </h1>
            <p className="text-base leading-relaxed text-[var(--text-secondary)]">{m.coursesSubtitle}</p>
          </header>
          {courses.length > 0 ? (
            <ul className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {courses.map((course, index) => (
                <li
                  key={course.id}
                  className={`flex min-w-0 flex-col gap-4 rounded-2xl border-2 border-transparent p-4 shadow-[var(--shadow-xs)] transition-colors hover:border-[var(--border-brand)] focus-within:border-[var(--border-focus)] sm:p-6 ${tones[index % tones.length]}`}
                >
                  {course.thumbnailUrl && (
                    <div className="relative aspect-[1.4] w-full overflow-hidden rounded-2xl">
                      <Image
                        src={course.thumbnailUrl}
                        alt=""
                        fill
                        sizes="(min-width: 1024px) 380px, (min-width: 768px) 45vw, 92vw"
                        className="object-cover"
                      />
                    </div>
                  )}
                  {course.category && (
                    <span className="w-fit rounded-full bg-[var(--bg-mint-soft)] px-3 py-1 text-xs font-semibold">
                      {course.category.name}
                    </span>
                  )}
                  <h2 className="text-[length:var(--font-size-h4)] leading-snug font-bold">{course.title}</h2>
                  {course.subtitle && (
                    <p className="text-sm leading-relaxed text-[var(--text-secondary)]">{course.subtitle}</p>
                  )}
                  <div className="mt-auto flex flex-col items-start gap-3">
                    {course.isEnrollmentOpen !== false && <Price money={course.price} lang="ar" locale="ar-EG" className="font-bold text-[var(--text-brand)]" />}
                    {course.isEnrollmentOpen === false && <span className="rounded-full bg-[var(--bg-mint-soft)] px-3 py-1 text-xs font-semibold">التسجيل مغلق</span>}
                    {course.isEnrollmentOpen !== false && <Button
                      asChild
                      className="h-12 rounded-xl bg-[var(--accent-500)] px-6 font-bold text-[var(--accent-foreground)] shadow-none hover:bg-[var(--accent-600)] active:bg-[var(--accent-700)]"
                    >
                      <Link href={kidsCourseHref(course.slug)}>{m.courses.cta}</Link>
                    </Button>}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title={m.emptyTitle} description={m.emptyDescription} />
          )}
        </section>

        <section
          aria-labelledby="kids-catalogue-cta"
          className="flex flex-col gap-6 rounded-2xl bg-[var(--brand-500)] px-6 py-8 text-[var(--text-on-brand)] md:min-h-[216px] md:flex-row md:items-center md:justify-between md:px-10"
        >
          <div className="max-w-lg space-y-3">
            <h2 id="kids-catalogue-cta" className="text-[length:var(--font-size-h2)] leading-tight font-bold">
              {copy.ctaTitle}
            </h2>
            <p className="text-base">{copy.ctaBody}</p>
          </div>
          <div className="grid min-w-0 gap-3 md:w-56">
            <Button asChild className="h-12 rounded-xl bg-[var(--accent-500)] font-bold text-[var(--accent-foreground)] shadow-none hover:bg-[var(--accent-600)] active:bg-[var(--accent-700)]">
              <Link href={`${kidsCoursesHref()}#kids-catalogue-heading`}>{m.navCta}</Link>
            </Button>
            <Button asChild className="h-12 rounded-xl bg-[var(--interactive-secondary-default)] font-bold text-[var(--text-primary)] shadow-none hover:bg-[var(--interactive-secondary-hover)] active:bg-[var(--interactive-secondary-pressed)]">
              <Link href={kidsPath('/contact')}>{copy.contact}</Link>
            </Button>
          </div>
        </section>
      </div>
    </div>
  );
}
