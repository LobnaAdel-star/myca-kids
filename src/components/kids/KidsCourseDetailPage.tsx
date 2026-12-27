import { BookOpen, ChevronDown, CircleCheck, LockKeyhole, PlayCircle } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { RichHtml } from '@/components/common/rich-html';
import { CourseReviews } from '@/components/course/detail/CourseReviews';
import { parseTab } from '@/components/course/detail/utils';
import { Breadcrumb, type BreadcrumbItem } from '@/components/layout';
import { Button, EmptyState } from '@/components/ui';
import type { Course } from '@/lib/api';
import { Price } from '@/lib/currency';
import { kidsCourseDetailLabels } from '@/lib/kids/labels/course-detail';
import { kidsMessages } from '@/lib/kids/messages';
import { kidsCoursesHref, kidsLearnHref, kidsPath } from '@/lib/kids/routing';

const copy = {
  about: 'عن هذه الدورة',
  more: 'اقرؤوا المزيد',
  enrollment: 'معلومات التسجيل',
  request: 'اطلبوا معلومات عن الدورة',
  preview: 'استكشفوا المعاينة العامة',
  topics: 'موضوعات الدورة',
};

export function KidsCourseDetailPage({
  course,
  tab,
}: {
  course: Course;
  tab: string | string[] | undefined;
}) {
  const m = kidsMessages;
  const labels = kidsCourseDetailLabels;
  const breadcrumb: BreadcrumbItem[] = [
    { label: m.breadcrumbHome, href: kidsPath('') },
    { label: m.breadcrumbCourses, href: kidsCoursesHref() },
    { label: course.title },
  ];
  const cover = course.previewImageUrl || course.thumbnailUrl;
  const sections = [...course.curriculum].sort((a, b) => a.position - b.position);
  const items = sections.flatMap((section) => [...section.items].sort((a, b) => a.position - b.position));
  const nextItem = items.find((item) => !item.isLocked && !item.isCompleted);
  const preview = items.find((item) => item.isPreview && !item.isLocked);
  const currentTab = parseTab(tab);

  return (
    <div className="mx-auto flex w-full max-w-[1312px] flex-1 flex-col gap-6 px-4 pt-8 pb-12 md:px-6 lg:px-8 min-[1440px]:px-4">
      <Breadcrumb items={breadcrumb} />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <header className="flex min-w-0 flex-col gap-3 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 lg:col-start-1">
          {cover && (
            <div className="relative aspect-video w-full overflow-hidden rounded-xl">
              <Image src={cover} alt="" fill sizes="(min-width: 1024px) 750px, 92vw" className="object-cover" />
            </div>
          )}
          <h1 className="text-[length:var(--font-size-h3)] leading-tight font-bold">{course.title}</h1>
        </header>

        <aside aria-labelledby="kids-enrollment" className="flex flex-col gap-4 rounded-3xl bg-[var(--bg-surface)] p-5 sm:p-6 lg:col-start-2 lg:row-span-3">
          <h2 id="kids-enrollment" className="text-[length:var(--font-size-h4)] leading-snug font-bold">{copy.enrollment}</h2>
          {course.isEnrollmentOpen !== false && <Price money={course.price} lang="ar" locale="ar-EG" className="font-bold text-[var(--text-brand)]" />}
          {course.isEnrollmentOpen === false && !course.isEnrolled && <p className="text-sm font-semibold text-[var(--text-secondary)]">التسجيل مغلق حالياً</p>}
          {(course.isEnrollmentOpen !== false || course.isEnrolled) && <Button asChild className="h-12 w-full rounded-full bg-[var(--accent-500)] font-bold text-[var(--accent-foreground)] shadow-none hover:bg-[var(--accent-600)] active:bg-[var(--accent-700)]">
            <Link href={course.isEnrolled ? kidsLearnHref(course.slug, nextItem?.id ?? null) : kidsPath(`/enroll/${encodeURIComponent(course.slug)}`)}>
              {course.isEnrolled ? labels.enroll.continueLearning : copy.request}
            </Link>
          </Button>}
          {preview && !course.isEnrolled && (
            <Button asChild className="h-12 w-full rounded-full bg-[var(--interactive-secondary-default)] font-bold text-[var(--text-brand)] shadow-none hover:bg-[var(--interactive-secondary-hover)] active:bg-[var(--interactive-secondary-pressed)]">
              <Link href={kidsLearnHref(course.slug, preview.id)}>{copy.preview}</Link>
            </Button>
          )}
        </aside>

        {(course.subtitle || course.description) && (
          <section aria-labelledby="kids-course-about" className="flex flex-col gap-3 lg:col-start-1">
            <h2 id="kids-course-about" className="text-[length:var(--font-size-h4)] leading-tight font-bold">{copy.about}</h2>
            <div className="space-y-3 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 text-[var(--text-secondary)]">
              {course.subtitle && <p>{course.subtitle}</p>}
              {course.description && (
                course.subtitle ? (
                  <details className="group">
                    <summary className="flex w-fit cursor-pointer list-none items-center gap-2 rounded-md font-bold text-[var(--text-brand)] marker:content-none hover:underline focus-visible:outline-2 focus-visible:outline-[var(--border-focus)]">
                      {copy.more}
                      <ChevronDown aria-hidden className="size-4 transition-transform group-open:rotate-180" />
                    </summary>
                    <RichHtml html={course.description} className="mt-4" />
                  </details>
                ) : <RichHtml html={course.description} />
              )}
            </div>
          </section>
        )}

        <section id="kids-course-content" aria-labelledby="kids-course-topics" className="flex flex-col gap-3 lg:col-start-1">
          <h2 id="kids-course-topics" className="text-[length:var(--font-size-h4)] leading-tight font-bold">{labels.curriculum.heading}</h2>
          {sections.some((section) => section.items.length > 0) ? (
            <div className="flex flex-col gap-3 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
              {sections.filter((section) => section.items.length > 0).map((section, index) => (
                <details key={section.id} open={index === 0 || currentTab === 'content'} className="group">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-lg p-2 font-bold text-[var(--text-brand)] marker:content-none hover:bg-[var(--bg-brand-soft)] focus-visible:outline-2 focus-visible:outline-[var(--border-focus)]">
                    {section.title || copy.topics}
                    <ChevronDown aria-hidden className="size-4 shrink-0 transition-transform group-open:rotate-180" />
                  </summary>
                  <ul className="mt-2 flex flex-col gap-1">
                    {[...section.items].sort((a, b) => a.position - b.position).map((item) => {
                      const Icon = item.isLocked ? LockKeyhole : item.isCompleted ? CircleCheck : item.isPreview ? PlayCircle : BookOpen;
                      const status = item.isLocked ? labels.curriculum.statusSignIn
                        : item.isCompleted ? labels.curriculum.statusCompleted
                          : item.isPreview ? labels.curriculum.statusPreview : labels.curriculum.itemTypes[item.type];
                      const contents = (
                        <>
                          <span className="flex min-w-0 flex-col gap-1">
                            <span className="font-bold">{item.title}</span>
                            <span className="text-xs text-[var(--text-secondary)]">{status}</span>
                          </span>
                          <Icon aria-hidden className="size-4 shrink-0 text-[var(--text-brand)]" />
                        </>
                      );
                      return (
                        <li key={item.id} className="rounded-xl border border-[var(--border-subtle)]">
                          {item.isLocked ? (
                            <div className="flex items-center justify-between gap-3 p-3">{contents}</div>
                          ) : (
                            <Link
                              href={kidsLearnHref(course.slug, item.id)}
                              className="flex items-center justify-between gap-3 rounded-xl p-3 hover:bg-[var(--bg-brand-soft)] focus-visible:outline-2 focus-visible:outline-[var(--border-focus)]"
                            >
                              {contents}
                            </Link>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </details>
              ))}
            </div>
          ) : (
            <EmptyState title={labels.curriculum.emptyTitle} description={labels.curriculum.emptyDescription} />
          )}
        </section>

        {(course.isEnrolled || course.rating.count > 0 || currentTab === 'reviews') && (
          <details open={currentTab === 'reviews'} className="group rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 lg:col-start-1">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-lg font-bold text-[var(--text-brand)] marker:content-none focus-visible:outline-2 focus-visible:outline-[var(--border-focus)]">
              {labels.tabs.reviews}
              <ChevronDown aria-hidden className="size-4 shrink-0 transition-transform group-open:rotate-180" />
            </summary>
            <div className="mt-4">
              <CourseReviews courseRef={course.slug} isEnrolled={course.isEnrolled} labels={labels} />
            </div>
          </details>
        )}
      </div>
    </div>
  );
}
