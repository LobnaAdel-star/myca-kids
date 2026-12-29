'use client';

import { Check, PlayCircle, Users } from 'lucide-react';
import Link from 'next/link';
import { telecomLandingMessages as m } from '@/lib/kids/messages/telecom-landing';
import { kidsTelecomLandingHref } from '@/lib/kids/routing';
import { ALL_STATIONS, type StationNumber } from '@/lib/kids/telecom-landing';
import { HeroIllustration } from './TelecomIllustrations';

export interface TelecomHeroProps {
  completedStations: ReadonlySet<StationNumber>;
  activeStation: StationNumber;
  onStartJourney: () => void;
  onOpenCourseInfo: () => void;
  onSelectStation: (station: StationNumber) => void;
}

export function TelecomHero({
  completedStations,
  activeStation,
  onStartJourney,
  onOpenCourseInfo,
  onSelectStation,
}: TelecomHeroProps) {
  return (
    <section id="overview" className="telecom-hero-surface pb-6 pt-6 lg:pb-10 lg:pt-10">
      <div className="kids-frame kids-frame--wide">
        <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-12">
          <div className="flex flex-col items-start gap-5">
            <nav aria-label="مسار الصفحة" className="text-sm font-medium text-muted-foreground">
              <Link href={kidsTelecomLandingHref()} className="underline-offset-4 hover:underline">
                {m.hero.breadcrumbHome}
              </Link>
              <span aria-hidden="true" className="mx-2">/</span>
              <span className="text-foreground">{m.hero.breadcrumbCurrent}</span>
            </nav>

            <h1 className="text-[length:var(--font-size-h1)] font-extrabold leading-[1.15] text-[var(--neutral-950)] lg:text-[56px]">
              {m.hero.title}
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-[var(--neutral-700)] lg:text-lg">
              {m.hero.body}
            </p>

            <div className="flex flex-col items-start gap-3 sm:flex-row sm:flex-wrap">
              <span className="inline-flex min-h-[40px] items-center gap-2 rounded-full bg-card px-4 py-1.5 text-sm font-bold text-[var(--neutral-950)] shadow-xs">
                <Users aria-hidden="true" className="size-4 text-[var(--brand-600)]" />
                {m.hero.ageBadge}
              </span>
              <span className="inline-flex min-h-[40px] items-center gap-2 rounded-full bg-card px-4 py-1.5 text-sm font-bold text-[var(--neutral-950)] shadow-xs">
                <PlayCircle aria-hidden="true" className="size-4 text-[var(--brand-600)]" />
                {m.hero.stationsBadge}
              </span>
            </div>

            <div className="flex w-full flex-col gap-3 pt-1 sm:w-auto sm:flex-row">
              <button
                type="button"
                onClick={onStartJourney}
                className="telecom-btn-yellow min-h-[48px] w-full px-8 text-base sm:w-auto"
              >
                {m.hero.primaryCta}
              </button>
              <button
                type="button"
                onClick={onOpenCourseInfo}
                className="telecom-btn-sky min-h-[48px] w-full px-8 text-base sm:w-auto"
              >
                {m.hero.secondaryCta}
              </button>
            </div>
          </div>

          <div className="w-full">
            <HeroIllustration />
          </div>
        </div>

        <div className="mt-8 flex justify-center lg:mt-10">
          <div
            role="navigation"
            aria-label="تقدّم المحطات"
            className="inline-flex items-center gap-3 rounded-full bg-card px-5 py-2.5 shadow-[var(--telecom-pill-shadow)]"
          >
            <span className="text-sm font-bold text-[var(--neutral-950)]" aria-live="polite">
              {m.stepper.progressLabel(completedStations.size, ALL_STATIONS.length)}
            </span>
            <div className="flex items-center gap-2">
              {ALL_STATIONS.map((station) => {
                const isDone = completedStations.has(station);
                const isCurrent = activeStation === station;
                return (
                  <button
                    key={station}
                    type="button"
                    onClick={() => onSelectStation(station)}
                    aria-label={m.stepper.stationAria(station)}
                    aria-current={isCurrent ? 'step' : undefined}
                    className={
                      isDone
                        ? 'inline-flex size-10 items-center justify-center rounded-full bg-[var(--accent-500)] text-sm font-extrabold text-[var(--neutral-950)] transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]'
                        : isCurrent
                          ? 'inline-flex size-10 items-center justify-center rounded-full bg-[var(--brand-700)] text-sm font-extrabold text-white transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]'
                          : 'inline-flex size-10 items-center justify-center rounded-full bg-[var(--neutral-100)] text-sm font-bold text-[var(--neutral-700)] transition-colors hover:bg-[var(--brand-100)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]'
                    }
                  >
                    {isDone ? <Check aria-hidden="true" className="size-4 stroke-[3]" /> : station}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
