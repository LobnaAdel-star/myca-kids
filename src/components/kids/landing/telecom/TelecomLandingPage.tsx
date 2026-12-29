'use client';

import { Check } from 'lucide-react';
import { useCallback, useState } from 'react';
import { telecomLandingMessages as m } from '@/lib/kids/messages/telecom-landing';
import type { StationNumber } from '@/lib/kids/telecom-landing';
import { CalloutBanner, EnrollmentSection, RegistrationSection } from './EnrollmentAndRegistration';
import { StationFour, StationOne, StationThree, StationTwo } from './StationCards';
import { TelecomFloatingActions } from './TelecomFloatingActions';
import { TelecomFooter } from './TelecomFooter';
import { TelecomHeader } from './TelecomHeader';
import { TelecomHero } from './TelecomHero';
import {
  EnvelopeMarker,
  HeadingSparkles,
  LightbulbIllustration,
  PhonesPairIllustration,
  PurplePhoneIllustration,
  TelecomTowerIllustration,
} from './TelecomIllustrations';
import { CourseInfoModal, LoginNoticeModal } from './TelecomModals';
import './telecom.css';

const STATION_NODE_COLOR: Record<StationNumber, string> = {
  1: 'bg-[var(--telecom-s1)]',
  2: 'bg-[var(--telecom-s2)]',
  3: 'bg-[var(--telecom-s3)]',
  4: 'bg-[var(--telecom-s4)]',
};

function StationNodeBadge({ station, completed }: { station: StationNumber; completed: boolean }) {
  return (
    <span
      aria-label={`المحطة ${station}${completed ? ' مكتملة' : ''}`}
      className={`telecom-node-ring inline-flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-extrabold text-[var(--neutral-950)] ${
        completed ? 'bg-[var(--accent-500)]' : STATION_NODE_COLOR[station]
      }`}
    >
      {completed ? <Check aria-hidden="true" className="size-5 stroke-[3]" /> : station}
    </span>
  );
}

interface StationRowProps {
  station: StationNumber;
  completed: boolean;
  cardPosition: 'start' | 'end';
  card: React.ReactNode;
  illustration: React.ReactNode;
}

function StationRow({ station, completed, cardPosition, card, illustration }: StationRowProps) {
  const isCardStart = cardPosition === 'start';

  return (
    <div id={`station-${station}`} className="relative scroll-mt-24">
      <div className="grid items-center gap-6 lg:grid-cols-[minmax(0,1fr)_56px_minmax(0,1fr)] lg:gap-8">
        <div className="flex items-start gap-4 lg:hidden">
          <div className="flex flex-col items-center pt-2">
            <StationNodeBadge station={station} completed={completed} />
          </div>
          <div className="flex flex-1 flex-col gap-5">
            <div className="flex justify-center">{illustration}</div>
            {card}
          </div>
        </div>

        <div className="hidden lg:block">{isCardStart ? card : illustration}</div>
        <div className="hidden justify-center lg:flex">
          <StationNodeBadge station={station} completed={completed} />
        </div>
        <div className="hidden lg:block">{isCardStart ? illustration : card}</div>
      </div>
    </div>
  );
}

export function TelecomLandingPage() {
  const [message, setMessage] = useState<string>(m.journey.defaultMessage);
  const [completedStations, setCompletedStations] = useState<Set<StationNumber>>(() => new Set());
  const [activeStation, setActiveStation] = useState<StationNumber>(1);
  const [courseInfoOpen, setCourseInfoOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);

  const markCompleted = useCallback((station: StationNumber) => {
    setCompletedStations((prev) => {
      if (prev.has(station)) return prev;
      const next = new Set(prev);
      next.add(station);
      return next;
    });
  }, []);

  const scrollToElement = useCallback((id: string) => {
    const element = document.getElementById(id);
    if (!element) return;
    element.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const handleSelectStation = useCallback(
    (station: StationNumber) => {
      setActiveStation(station);
      scrollToElement(`station-${station}`);
    },
    [scrollToElement],
  );

  const handleSendMessage = useCallback(
    (nextMessage: string) => {
      setMessage(nextMessage);
      setActiveStation(2);
      markCompleted(1);
    },
    [markCompleted],
  );

  const handleCompleteStation2 = useCallback(() => {
    setActiveStation(3);
    markCompleted(2);
  }, [markCompleted]);

  const handleCompleteStation3 = useCallback(() => {
    setActiveStation(4);
    markCompleted(3);
  }, [markCompleted]);

  const handleCompleteStation4 = useCallback(() => {
    markCompleted(4);
  }, [markCompleted]);

  return (
    <div
      data-landing-page
      data-telecom-landing
      className="flex min-h-screen flex-1 flex-col bg-[var(--telecom-page-bg)] text-foreground"
    >
      <TelecomHeader activePage="about" onOpenLogin={() => setLoginOpen(true)} />

      <TelecomHero
        completedStations={completedStations}
        activeStation={activeStation}
        onStartJourney={() => handleSelectStation(1)}
        onOpenCourseInfo={() => setCourseInfoOpen(true)}
        onSelectStation={handleSelectStation}
      />

      <section id="lab" className="kids-frame kids-frame--wide relative py-10 lg:py-14">
        <div className="mb-8 flex flex-col items-center gap-2 text-center">
          <HeadingSparkles>
            <h2 className="text-[length:var(--font-size-h2)] font-extrabold text-[var(--neutral-950)]">
              {m.journey.title}
            </h2>
          </HeadingSparkles>
          <p className="max-w-xl text-sm text-muted-foreground">{m.journey.subtitle}</p>
        </div>

        <div className="mb-8 flex justify-start ps-1 lg:justify-center lg:ps-0">
          <EnvelopeMarker message={message} />
        </div>

        <div className="relative">
          <svg
            aria-hidden="true"
            viewBox="0 0 8 600"
            preserveAspectRatio="none"
            className="pointer-events-none absolute bottom-0 start-4 top-0 h-full w-2 lg:hidden"
            fill="none"
          >
            <line
              x1="4"
              y1="0"
              x2="4"
              y2="600"
              stroke="var(--telecom-dot-line)"
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray="1 14"
              vectorEffect="non-scaling-stroke"
              className="telecom-path-dots"
            />
          </svg>

          <svg
            aria-hidden="true"
            viewBox="0 0 120 1200"
            preserveAspectRatio="none"
            className="pointer-events-none absolute bottom-0 left-1/2 top-0 hidden h-full w-28 -translate-x-1/2 lg:block"
            fill="none"
          >
            <path
              d="M 60 0 C 104 120, 104 180, 60 300 C 16 420, 16 480, 60 600 C 104 720, 104 780, 60 900 C 16 1020, 16 1080, 60 1200"
              stroke="var(--telecom-dot-line)"
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray="1 14"
              vectorEffect="non-scaling-stroke"
              className="telecom-path-dots"
            />
            <path
              d="M 60 0 C 104 120, 104 180, 60 300 C 16 420, 16 480, 60 600 C 104 720, 104 780, 60 900 C 16 1020, 16 1080, 60 1200"
              stroke="var(--accent-500)"
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray="1 219"
              vectorEffect="non-scaling-stroke"
              className="telecom-path-packet"
            />
          </svg>

          <div className="relative z-10 flex flex-col gap-12 lg:gap-16">
            <StationRow
              station={1}
              completed={completedStations.has(1)}
              cardPosition="start"
              card={
                <StationOne
                  message={message}
                  completed={completedStations.has(1)}
                  onSendMessage={handleSendMessage}
                />
              }
              illustration={<PhonesPairIllustration message={message} />}
            />

            <StationRow
              station={2}
              completed={completedStations.has(2)}
              cardPosition="end"
              card={
                <StationTwo
                  message={message}
                  completed={completedStations.has(2)}
                  onComplete={handleCompleteStation2}
                />
              }
              illustration={<PurplePhoneIllustration />}
            />

            <StationRow
              station={3}
              completed={completedStations.has(3)}
              cardPosition="start"
              card={<StationThree message={message} onComplete={handleCompleteStation3} />}
              illustration={<TelecomTowerIllustration />}
            />

            <StationRow
              station={4}
              completed={completedStations.has(4)}
              cardPosition="end"
              card={<StationFour onComplete={handleCompleteStation4} />}
              illustration={<LightbulbIllustration />}
            />
          </div>
        </div>
      </section>

      <CalloutBanner
        completedStations={completedStations}
        onGoToStation={handleSelectStation}
        onGoToRegistration={() => scrollToElement('register')}
      />

      <EnrollmentSection onOpenCourseInfo={() => setCourseInfoOpen(true)} />

      <RegistrationSection />

      <TelecomFooter />

      <TelecomFloatingActions />

      <CourseInfoModal open={courseInfoOpen} onOpenChange={setCourseInfoOpen} />
      <LoginNoticeModal
        open={loginOpen}
        onOpenChange={setLoginOpen}
        onExploreCourse={() => handleSelectStation(1)}
      />
    </div>
  );
}
