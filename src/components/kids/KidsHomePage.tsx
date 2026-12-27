import { BookOpen, Compass, Gamepad2, Lightbulb, MessageCircle, Minus, Plus, Sparkles, Users, Wifi } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { Button } from '@/components/ui';
import { Price } from '@/lib/currency';
import type { CourseSummary } from '@/lib/api';
import { kidsMessages } from '@/lib/kids/messages';
import type { KidsMessages } from '@/lib/kids/messages';
import { kidsCourseHref, kidsCoursesHref, kidsPath } from '@/lib/kids/routing';
import { KidsContactForm } from './KidsContactForm';

type Tone = 'accent' | 'purple' | 'brand' | 'mint';

const SOFT_BG: Record<Tone, string> = {
  accent: 'bg-[var(--accent-50)]',
  purple: 'bg-[var(--purple-50)]',
  brand: 'bg-[var(--brand-50)]',
  mint: 'bg-[var(--mint-50)]',
};

const VALUE_ICONS = [MessageCircle, Users, Compass, BookOpen];

const COURSE_TONES: Tone[] = ['accent', 'purple', 'brand'];
const STEP_TONES: Tone[] = ['accent', 'purple', 'mint'];
const FEATURE_TONES: Tone[] = ['brand', 'accent', 'purple', 'mint'];
const FEATURE_ICONS = [Gamepad2, Wifi, Lightbulb, Sparkles];
const FEATURE_POSITIONS = [
  'lg:col-start-1 lg:row-start-1',
  'lg:col-start-3 lg:row-start-1',
  'lg:col-start-1 lg:row-start-2',
  'lg:col-start-3 lg:row-start-2',
];

const HERO_IMAGE = '/kids/figma/hero-robot-and-children.jpg';
const PINK_ROBOT = '/kids/figma/robot-wifi-pink.jpg';

function Eyebrow({ children }: { children: string }) {
  return <p className="text-sm font-bold text-[var(--brand-700)]">{children}</p>;
}

function SectionHeading({ children }: { children: string }) {
  return <h2 className="text-[length:var(--font-size-h2)] font-bold leading-tight text-foreground">{children}</h2>;
}

function YellowButton({ href, children }: { href: string; children: string }) {
  return (
    <Link href={href} className="kids-yellow-action w-full px-6 sm:w-auto lg:min-w-56">{children}</Link>
  );
}

function Hero({ m }: { m: KidsMessages }) {
  return (
    <section className="bg-card">
      <div className="kids-frame kids-frame--wide grid items-center gap-6 md:grid-cols-2 lg:min-h-[552px] lg:gap-9">
        <div className="flex flex-col items-start gap-5">
          <Eyebrow>{m.hero.eyebrow}</Eyebrow>
          <h1 className="text-[length:var(--font-size-display-xl)] font-extrabold leading-tight text-foreground">
            <span className="block">{m.hero.titleLead}</span>
            <span className="block text-[var(--purple-700)]">{m.hero.titleAccent}</span>
          </h1>
          <p className="text-lg font-bold text-foreground">{m.hero.subtitle}</p>
          <p className="text-[length:var(--font-size-body-lg)] leading-relaxed text-muted-foreground">{m.hero.body}</p>
          <div className="flex w-full flex-wrap gap-4">
            <YellowButton href={kidsCoursesHref()}>{m.hero.primary}</YellowButton>
            <Button asChild size="lg" variant="secondary" className="w-full rounded-2xl font-bold shadow-none active:bg-[var(--interactive-secondary-pressed)] sm:w-auto lg:min-w-56">
              <Link href={`${kidsPath('')}#steps`}>{m.hero.secondary}</Link>
            </Button>
          </div>
          <p className="text-sm text-muted-foreground">{m.hero.footnote}</p>
        </div>
        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[var(--radius-3xl)] md:aspect-[622/552]">
          <Image src={HERO_IMAGE} alt="" fill preload sizes="(min-width: 1280px) 622px, (min-width: 768px) 48vw, 95vw" className="object-cover" />
        </div>
      </div>
    </section>
  );
}

function ValueStrip({ m }: { m: KidsMessages }) {
  return (
    <section className="bg-card">
      <ul className="kids-frame kids-frame--wide grid gap-6 sm:grid-cols-2 lg:min-h-[76px] lg:grid-cols-4">
        {m.values.map((item, index) => {
          const Icon = VALUE_ICONS[index];

          return (
            <li key={item.title} className="flex gap-4 px-3 py-3">
              <Icon aria-hidden="true" className="mt-1 size-5 shrink-0 text-[var(--brand-700)]" />
              <div className="flex flex-col gap-2">
                <span className="text-sm font-bold text-foreground">{item.title}</span>
                <span className="text-sm text-muted-foreground">{item.body}</span>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function CoursesSection({ m, courses }: { m: KidsMessages; courses: CourseSummary[] }) {
  return (
    <section className="bg-card">
      <div className="kids-frame kids-frame--wide flex flex-col gap-6">
        <div className="flex flex-col items-start gap-3">
          <Eyebrow>{m.courses.eyebrow}</Eyebrow>
          <SectionHeading>{m.courses.title}</SectionHeading>
          <p className="text-lg text-muted-foreground">{m.courses.subtitle}</p>
        </div>
        {courses.length === 0 ? (
          <p className="text-muted-foreground">{m.courses.empty}</p>
        ) : (
          <ul className="grid gap-6 md:grid-cols-3">
            {courses.map((course, index) => {
              const tone = COURSE_TONES[index % COURSE_TONES.length];
              return (
                <li key={course.id} className={`flex flex-col gap-4 rounded-[var(--radius-2xl)] p-6 focus-within:ring-[3px] focus-within:ring-primary ${SOFT_BG[tone]}`}>
                  <div className="relative aspect-[360/260] w-full overflow-hidden rounded-[var(--radius-2xl)]">
                    <Image src="/kids/figma/robot-yellow-scene.jpg" alt="" fill sizes="(min-width: 768px) 33vw, 95vw" className="object-cover" />
                  </div>
                  {course.category && (
                    <span className="w-fit rounded-full bg-card px-3 py-1 text-xs font-bold uppercase text-foreground">
                      {course.category.name}
                    </span>
                  )}
                  <h3 className="text-[length:var(--font-size-h4)] font-bold text-foreground">{course.title}</h3>
                  {course.subtitle && <p className="text-sm text-muted-foreground">{course.subtitle}</p>}
                  {course.isEnrollmentOpen !== false && !course.isFree && <Price money={course.price} locale="ar-EG" className="text-lg font-bold text-primary" />}
                  {course.isEnrollmentOpen === false ? <span className="text-sm font-semibold text-muted-foreground">التسجيل مغلق</span> : <Link href={kidsCourseHref(course.slug)} className="kids-yellow-action mt-auto w-fit px-6 lg:min-w-56">{m.courses.cta}</Link>}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}

function StepsSection({ m }: { m: KidsMessages }) {
  return (
    <section id="steps" className="bg-card">
      <div className="kids-frame kids-frame--wide flex flex-col gap-6">
        <div className="flex flex-col items-start gap-3">
          <Eyebrow>{m.steps.eyebrow}</Eyebrow>
          <SectionHeading>{m.steps.title}</SectionHeading>
        </div>
        <ol className="grid gap-6 md:grid-cols-3">
          {m.steps.items.map((step, index) => (
            <li key={step.title} className={`flex flex-col gap-4 rounded-[var(--radius-2xl)] p-8 ${SOFT_BG[STEP_TONES[index]]}`}>
              <span className="text-[length:var(--font-size-h2)] font-bold text-[var(--brand-800)]">{String(index + 1).padStart(2, '0').replace(/\d/g, (digit) => '٠١٢٣٤٥٦٧٨٩'[Number(digit)])}</span>
              <span className="text-2xl font-bold text-foreground">{step.title}</span>
              <p className="text-muted-foreground">{step.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function ImagineSection({ m }: { m: KidsMessages }) {
  return (
    <section className="bg-card">
      <div className="kids-frame kids-frame--wide flex flex-col gap-6">
        <div className="flex flex-col items-start gap-3">
          <Eyebrow>{m.imagine.eyebrow}</Eyebrow>
          <SectionHeading>{m.imagine.title}</SectionHeading>
          <p className="text-lg text-muted-foreground">{m.imagine.subtitle}</p>
        </div>
        <div className="grid gap-6 md:grid-cols-2">
          <div className={`flex flex-col gap-4 rounded-3xl p-6 ${SOFT_BG.brand}`}>
            <div className="relative aspect-[3/2] w-full overflow-hidden rounded-[var(--radius-3xl)]">
              <Image src={HERO_IMAGE} alt="" fill sizes="(min-width: 768px) 45vw, 95vw" className="object-cover" />
            </div>
            <p className="text-xs text-muted-foreground">{m.imagine.caption}</p>
            <h3 className="text-xl font-bold text-foreground">{m.imagine.feature.title}</h3>
            <p className="text-muted-foreground">{m.imagine.feature.body}</p>
          </div>
          <div className="flex flex-col gap-6">
            {m.imagine.cards.map((card, index) => (
              <div key={card.title} className={`flex flex-col gap-2 rounded-3xl p-6 ${SOFT_BG[index === 0 ? 'accent' : 'mint']}`}>
                <h3 className="text-xl font-bold text-foreground">{card.title}</h3>
                <p className="text-muted-foreground">{card.body}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function DecisionsSection({ m }: { m: KidsMessages }) {
  return (
    <section id="parents" className="bg-card">
      <div className="kids-frame kids-frame--wide flex flex-col gap-6">
        <div className="flex flex-col items-start gap-3">
          <Eyebrow>{m.decisions.eyebrow}</Eyebrow>
          <SectionHeading>{m.decisions.title}</SectionHeading>
          <p className="text-lg text-muted-foreground">{m.decisions.subtitle}</p>
        </div>
        <ul className="grid gap-6 md:grid-cols-3">
          {m.decisions.items.map((item) => (
            <li key={item.title} className={`flex flex-col gap-3 rounded-2xl p-6 ${SOFT_BG.brand}`}>
              <h3 className="text-xl font-bold text-foreground">{item.title}</h3>
              <p className="text-muted-foreground">{item.body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function FeaturesSection({ m }: { m: KidsMessages }) {
  return (
    <section id="why-us" className={SOFT_BG.brand}>
      <div className="kids-frame flex flex-col items-center gap-10 py-16 lg:py-20">
        <div className="flex flex-col items-center gap-3 text-center">
          <Eyebrow>{m.features.eyebrow}</Eyebrow>
          <h2 className="text-[length:var(--font-size-h2)] font-bold leading-tight text-foreground">
            {m.features.titleLead} <span className="text-[var(--purple-700)]">{m.features.titleAccent}</span>
          </h2>
          <p className="max-w-2xl text-lg text-muted-foreground">{m.features.subtitle}</p>
        </div>
        <div className="grid w-full items-stretch gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.92fr)_minmax(0,1fr)]">
          <div className="relative mx-auto aspect-square w-full max-w-[368px] self-center overflow-hidden rounded-full lg:col-start-2 lg:row-span-2 lg:row-start-1">
            <Image src={PINK_ROBOT} alt="" fill sizes="(min-width: 1024px) 368px, min(90vw, 368px)" className="object-cover" />
          </div>
          {m.features.items.map((item, index) => {
            const Icon = FEATURE_ICONS[index];

            return (
              <div key={item.title} className={`flex flex-col gap-3 rounded-[var(--radius-2xl)] p-6 ${SOFT_BG[FEATURE_TONES[index]]} ${FEATURE_POSITIONS[index]}`}>
                <span className="flex size-12 items-center justify-center rounded-2xl bg-card text-[var(--brand-700)]">
                  <Icon aria-hidden="true" className="size-6" />
                </span>
                <h3 className="text-xl font-bold text-foreground">{item.title}</h3>
                <p className="text-muted-foreground">{item.body}</p>
              </div>
            );
          })}
        </div>
        <Button asChild size="lg" className="rounded-full bg-accent text-accent-foreground hover:bg-accent-hover">
          <Link href={kidsCoursesHref()}>{m.features.cta}</Link>
        </Button>
      </div>
    </section>
  );
}

function FaqSection({ m }: { m: KidsMessages }) {
  return (
    <section id="faq" className="bg-card">
      <div className="kids-frame kids-frame--wide flex flex-col gap-6">
        <div className="flex flex-col items-start gap-3">
          <Eyebrow>{m.faq.eyebrow}</Eyebrow>
          <SectionHeading>{m.faq.title}</SectionHeading>
        </div>
        <div className="flex flex-col gap-2">
          {m.faq.items.map((item, index) => (
            <details key={item.question} name="kids-faq" open={index === 0} className="group rounded-2xl">
              <summary className="kids-faq-summary flex min-h-16 cursor-pointer items-center justify-between gap-4 rounded-2xl px-4 py-5 text-lg font-bold focus-visible:outline-2 focus-visible:outline-offset-2 md:min-h-24 md:px-6">
                {item.question}
                <Plus aria-hidden="true" className="size-4 shrink-0 group-open:hidden" />
                <Minus aria-hidden="true" className="hidden size-4 shrink-0 group-open:block" />
              </summary>
              <p className="px-4 pb-6 text-muted-foreground md:px-6">{item.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

function AppSection({ m }: { m: KidsMessages }) {
  return (
    <section className={SOFT_BG.brand}>
      <div className="kids-frame grid items-center gap-10 py-16 md:grid-cols-2">
        <div className="mx-auto flex w-full max-w-xs flex-col gap-3 rounded-[2.5rem] bg-[var(--brand-950)] p-5 text-white">
          <p className="text-center text-sm">{m.app.phoneTagline}</p>
          <p className="text-center text-xl font-bold">{m.app.phoneTitle}</p>
          <div className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl">
            <Image src={PINK_ROBOT} alt="" fill sizes="280px" className="object-cover" />
          </div>
          <span className="rounded-full bg-accent px-4 py-2 text-center font-bold text-accent-foreground">{m.app.phoneCta}</span>
        </div>
        <div className="flex flex-col items-start gap-5">
          <h2 className="text-3xl font-extrabold text-foreground md:text-4xl">{m.app.title}</h2>
          <p className="text-lg text-muted-foreground">{m.app.body}</p>
          <p className="text-sm text-muted-foreground">{m.app.status}</p>
          <div className="grid w-full gap-3 sm:grid-cols-2">
            <Button disabled size="lg" className="rounded-full">{m.app.ios}</Button>
            <Button disabled size="lg" className="rounded-full">{m.app.android}</Button>
          </div>
          <div className="flex w-full flex-col gap-3 rounded-3xl bg-accent p-6">
            <h3 className="text-xl font-bold text-accent-foreground">{m.app.formTitle}</h3>
            <p className="text-sm text-accent-foreground">{m.app.formNote}</p>
            <YellowButton href={kidsPath('/contact')}>{m.app.formCta}</YellowButton>
          </div>
        </div>
      </div>
    </section>
  );
}

function ContactSection({ m }: { m: KidsMessages }) {
  return (
    <section className="bg-card">
      <div className="kids-frame grid items-start gap-10 pb-16 pt-20 md:grid-cols-2">
        <div className="flex flex-col items-start gap-5">
          <Eyebrow>{m.contact.eyebrow}</Eyebrow>
          <h2 className="text-[length:var(--font-size-h2)] font-bold leading-tight text-foreground">{m.contact.title}</h2>
          <p className="text-lg text-muted-foreground">{m.contact.body}</p>
          <div className="relative mx-auto aspect-square w-full max-w-sm overflow-hidden rounded-full ring-8 ring-[var(--accent-50)]">
            <Image src={HERO_IMAGE} alt="" fill sizes="(min-width: 768px) 384px, 90vw" className="object-cover" />
          </div>
          <ul className="flex flex-wrap gap-2">
            {m.contact.chips.map((chip) => (
              <li key={chip} className="rounded-full bg-card px-4 py-2 text-sm font-bold text-foreground">{chip}</li>
            ))}
          </ul>
        </div>
        <div className="flex flex-col gap-5 rounded-3xl bg-card p-6 shadow-md">
          <h3 className="text-2xl font-bold text-foreground">{m.contact.cardTitle}</h3>
          <KidsContactForm />
        </div>
      </div>
    </section>
  );
}

function CtaBanner({ m }: { m: KidsMessages }) {
  return (
    <section className="bg-card">
      <div className="kids-frame kids-frame--wide">
        <div className="flex flex-col items-start justify-between gap-6 rounded-[var(--radius-2xl)] bg-[var(--brand-500)] p-8 text-white md:flex-row md:items-center lg:min-h-[216px] lg:p-10">
          <div className="flex flex-col gap-2">
            <h2 className="text-3xl font-extrabold md:text-4xl">{m.cta.title}</h2>
            <p className="text-white/90">{m.cta.body}</p>
          </div>
          <div className="flex w-full flex-col gap-3 md:w-auto">
            <YellowButton href={kidsCoursesHref()}>{m.cta.primary}</YellowButton>
            <Button asChild size="lg" variant="secondary" className="w-full rounded-2xl font-bold shadow-none active:bg-[var(--interactive-secondary-pressed)] sm:w-auto lg:min-w-56">
              <Link href={kidsPath('/contact')}>{m.cta.secondary}</Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}

export function KidsHomePage({ courses }: { courses: CourseSummary[] }) {
  const m = kidsMessages;
  return (
    <div className="flex flex-1 flex-col gap-8 bg-card pb-8 pt-8 lg:gap-12 lg:pb-12 lg:pt-12">
      <Hero m={m} />
      <ValueStrip m={m} />
      <CoursesSection m={m} courses={courses} />
      <StepsSection m={m} />
      <ImagineSection m={m} />
      <DecisionsSection m={m} />
      <FeaturesSection m={m} />
      <FaqSection m={m} />
      <AppSection m={m} />
      <ContactSection m={m} />
      <CtaBanner m={m} />
    </div>
  );
}
